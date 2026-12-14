// Shared normalization and frame-command boundary for HoloPull.
export function boundedNumber(value, fallback, min, max) {
  const number = typeof value === 'number' ? value :
    typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Math.max(min, Math.min(max, Number.isFinite(number) ? number : fallback));
}
export const normalizeStars = value => Math.round(boundedNumber(value, 5, 1, 5));
export const normalizePower = value => boundedNumber(value, 0.95, 0.15, 1);
export const normalizeWake = value => boundedNumber(value, 4500, 0, 15000);

// Direct parents may be cross-origin; unrelated windows and standalone self-messages are not commands.
export function isParentCommand(event, sceneWindow = window) {
  return !!event && sceneWindow.parent !== sceneWindow && event.source === sceneWindow.parent &&
    !!event.data && typeof event.data === 'object' && typeof event.data.type === 'string';
}

/** Signal that the scene module reached its initialization boundary. */
export function announceSceneReady(component, sceneWindow = window) {
  if (sceneWindow.parent === sceneWindow) return;
  const session = new URLSearchParams(sceneWindow.location.search).get('hp-session');
  if (session !== null) sceneWindow.parent.postMessage({ type: 'hp:ready', component, session }, '*');
}

/** Release owned resources on permanent page exit; preserve back-forward-cache pages. */
export function onSceneExit(cleanup, sceneWindow = window) {
  let disposed = false;
  const exit = event => {
    if (disposed || event.persisted) return;
    disposed = true;
    sceneWindow.removeEventListener('pagehide', exit);
    cleanup();
  };
  sceneWindow.addEventListener('pagehide', exit);
  return exit;
}

/** Send a semantic event scoped to the current embedded scene session. */
export function postSceneEvent(component, event, detail, sceneWindow = window) {
  if (sceneWindow.parent === sceneWindow) return;
  const session = new URLSearchParams(sceneWindow.location.search).get('hp-session');
  if (session !== null) sceneWindow.parent.postMessage({ type: 'hp:event', component, event, detail, session }, '*');
}

/** Coalesce all frame requests into one pending animation callback. */
export function createFrameScheduler(callback, request = fn => requestAnimationFrame(fn), cancel = id => cancelAnimationFrame(id)) {
  let pending = null;
  let disposed = false;
  let paused = false;
  let callbacks = 0;
  let generation = 0;
  const cancelPending = () => {
    generation++;
    const id = pending;
    pending = null;
    if (id !== null) cancel(id);
  };
  const schedule = () => {
    if (disposed || paused || pending !== null) return;
    const token = ++generation;
    pending = request(time => {
      if (token !== generation || disposed || paused) return;
      pending = null;
      generation++; // A delivered callback is consumed even if a duplicate arrives.
      callbacks++;
      callback(time);
    });
  };
  schedule.snapshot = () => ({callbacks, pending: pending !== null, disposed, paused});
  schedule.pause = () => {
    if (disposed || paused) return;
    paused = true;
    cancelPending();
  };
  schedule.resume = () => {
    if (disposed || !paused) return;
    paused = false;
    schedule();
  };
  schedule.dispose = () => {
    if (disposed) return;
    disposed = true;
    paused = true;
    cancelPending();
  };
  return schedule;
}

/** Own asynchronously loaded resources. Concurrent callers share work; failures can retry. */
export function createResourceCache({attach = () => {}, dispose = value => value.dispose()} = {}) {
  const ready = new Map(), pending = new Map();
  let closed = false;
  const released = new WeakSet();
  const release = value => {
    // Resource caches own objects; aliases must never dispose the same object twice.
    if (value !== null && (typeof value === 'object' || typeof value === 'function')){
      if (released.has(value)) return;
      released.add(value);
    }
    try { dispose(value); } catch {}
  };
  return {
    get size(){ return ready.size; },
    get(key){ return ready.get(key); },
    values(){ return ready.values(); },
    load(key, factory){
      if (closed) return Promise.reject(new Error('Resource cache disposed'));
      if (ready.has(key)) return Promise.resolve(ready.get(key));
      if (pending.has(key)) return pending.get(key);
      const promise = Promise.resolve().then(() => {
        if (closed) throw new Error('Resource cache disposed');
        return factory();
      }).then(value => {
        if (closed) { release(value); throw new Error('Resource cache disposed'); }
        try { attach(value, key); } catch (error) { release(value); throw error; }
        // Attachment can synchronously trigger owner disposal.
        if (closed) { release(value); throw new Error('Resource cache disposed during attachment'); }
        ready.set(key, value);
        return value;
      }).finally(() => pending.delete(key));
      pending.set(key, promise);
      return promise;
    },
    dispose(){
      if (closed) return;
      closed = true;
      for (const value of ready.values()) release(value);
      ready.clear();
      pending.clear();
    }
  };
}

/** Collect exclusively owned resources from an imported model, never from a shared scene. */
export function collectModelResources(root){
  const geometries = new Set(), materials = new Set(), textures = new Set(), skeletons = new Set();
  root.traverse(node => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.skeleton) skeletons.add(node.skeleton);
    for (const material of (Array.isArray(node.material) ? node.material : [node.material])) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      for (const uniform of Object.values(material.uniforms || {})) if (uniform?.value?.isTexture) textures.add(uniform.value);
    }
  });
  return {geometries, materials, textures, skeletons};
}
export function disposeModelResources(resources, {keepGeometry = false} = {}){
  const images = new Set();
  for (const texture of resources.textures) {
    const image = texture.source?.data;
    if (image && typeof image.close === 'function') images.add(image);
  }
  const groups = [resources.materials, resources.textures];
  if (!keepGeometry) groups.push(resources.geometries, resources.skeletons);
  for (const group of groups) for (const resource of group) { try { resource.dispose?.(); } catch {} }
  for (const image of images) { try { image.close(); } catch {} }
}

/** Opt-in browser-test diagnostics; no metrics are sent over the network. */
export function exposePerformanceProbe(schedule, renderers, sceneWindow = window, lifecycle = null){
  if (sceneWindow.__hpMeasure !== true) return;
  sceneWindow.__hpReadMetrics = () => ({
    scheduler: schedule.snapshot(),
    context: lifecycle?.snapshot() ?? null,
    renderers: renderers.map(renderer => ({
      canvasId: renderer.domElement.id,
      width: renderer.domElement.width,
      height: renderer.domElement.height,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs?.length ?? null,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      frame: renderer.info.render.frame
    }))
  });
}

/** Own a single delayed callback; replacement and cancellation invalidate stale work. */
export function createLatestTimer(request = (fn, ms) => setTimeout(fn, ms), cancel = id => clearTimeout(id)){
  let pending = null, generation = 0;
  function clear(){
    generation++;
    if (pending !== null) cancel(pending);
    pending = null;
  }
  return {
    clear,
    schedule(fn, ms){
      clear();
      const token = generation;
      pending = request(() => {
        if (token !== generation) return;
        pending = null;
        generation++;
        fn();
      }, ms);
    }
  };
}

/** Preserve caller state across a multipass render, including exceptions. */
export function captureRendererState(renderer, color, scissor){
  renderer.getClearColor(color);
  renderer.getScissor(scissor);
  const alpha = renderer.getClearAlpha();
  const scissorTest = renderer.getScissorTest();
  const target = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace?.() ?? 0;
  const mip = renderer.getActiveMipmapLevel?.() ?? 0;
  const autoClear = renderer.autoClear;
  return () => {
    try {
      renderer.setClearColor(color, alpha);
      renderer.setScissor(scissor);
      renderer.setScissorTest(scissorTest);
      // Rebinding after restoring global scissor preserves target-local viewport/scissor.
      renderer.setRenderTarget(target, face, mip);
    } finally {
      renderer.autoClear = autoClear;
    }
  };
}
