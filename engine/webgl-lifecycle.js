/** Independent lifecycle bridge for one scene's initialized WebGL canvases.
 * Three.js owns context recreation; the application owns scheduling and invalidation.
 * Install after renderer construction. Never force context loss during ordinary cleanup.
 */
export function bindWebGLContexts(canvases, schedule, {onRestore = () => {}} = {}){
  const targets = [...new Set(canvases)];
  const lost = new Set();
  let disposed = false;
  const listeners = [];
  for (const canvas of targets){
    const lose = event => {
      event.preventDefault();
      if (disposed || lost.has(canvas)) return;
      lost.add(canvas);
      schedule.pause();
    };
    const restore = () => {
      if (disposed || !lost.has(canvas)) return;
      // Keep the scheduler suspended until every canvas and the invalidation hook are ready.
      onRestore(canvas);
      lost.delete(canvas);
      if (!lost.size) schedule.resume();
    };
    canvas.addEventListener('webglcontextlost', lose);
    canvas.addEventListener('webglcontextrestored', restore);
    listeners.push([canvas, lose, restore]);
  }
  return {
    snapshot: () => Object.freeze({lost: lost.size, canvases: targets.length, disposed}),
    dispose(){
      if (disposed) return;
      disposed = true;
      for (const [canvas, lose, restore] of listeners){
        canvas.removeEventListener('webglcontextlost', lose);
        canvas.removeEventListener('webglcontextrestored', restore);
      }
      lost.clear();
      listeners.length = 0;
      targets.length = 0;
    }
  };
}


// Cap the drawing buffer independently of CSS layout and preserve the existing
// scene DPR preference when the hardware and pixel budget can accommodate it.
export const MAX_DRAWING_DIMENSION = 4096;
export const MAX_DRAWING_PIXELS = 8 * 1024 * 1024;
const limitsByRenderer = new WeakMap();
const lastDrawingSize = new WeakMap();

export function computeRenderScale(width, height, preferred, maxDimension = MAX_DRAWING_DIMENSION, maxPixels = MAX_DRAWING_PIXELS){
  if (![width,height,preferred,maxDimension,maxPixels].every(Number.isFinite) ||
      Math.min(width,height,preferred,maxDimension,maxPixels) <= 0) throw new RangeError('Invalid drawing buffer dimensions or limits');
  return Math.min(preferred,maxDimension / Math.max(width,height),Math.sqrt(maxPixels / width / height));
}

export function rendererDimensionLimit(renderer){
  if (limitsByRenderer.has(renderer)) return limitsByRenderer.get(renderer);
  const gl = renderer.getContext();
  const viewport = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const limit = Math.min(MAX_DRAWING_DIMENSION,renderer.capabilities.maxTextureSize,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),viewport[0],viewport[1]);
  if (!Number.isFinite(limit) || limit < 2) throw new Error('WebGL drawing dimensions unavailable');
  limitsByRenderer.set(renderer,limit);
  return limit;
}

export function resizeSceneRenderer(renderer, width, height, preferred){
  const w = Math.max(1,width), h = Math.max(1,height);
  const scale = computeRenderScale(w,h,preferred,rendererDimensionLimit(renderer));
  const previous = lastDrawingSize.get(renderer);
  if (!previous || previous.w !== w || previous.h !== h || previous.scale !== scale){
    renderer.setDrawingBufferSize(w,h,scale);
    lastDrawingSize.set(renderer,{w,h,scale});
  }
  return scale;
}

function reportUnavailable(component, sceneWindow){
  const doc = sceneWindow.document;
  if (!doc.getElementById('hp-webgl-unavailable')){
    const message = doc.createElement('div');
    message.id = 'hp-webgl-unavailable';
    message.setAttribute('role','alert');
    message.textContent = 'This 3D demo needs WebGL 2 and floating-point rendering support. Enable hardware acceleration or try a compatible browser.';
    Object.assign(message.style,{position:'fixed',inset:'0',display:'grid',placeItems:'center',
      padding:'24px',boxSizing:'border-box',background:'#fffaf2',color:'#3d2470',
      font:'600 16px/1.5 system-ui, sans-serif',textAlign:'center',zIndex:'2147483647'});
    // Initialization has aborted. Remove unreachable controls from layout and tab order.
    message.style.overflow = 'auto';
    doc.body.replaceChildren(message);
  }
  const session = new URLSearchParams(sceneWindow.location.search).get('hp-session');
  if (sceneWindow.parent !== sceneWindow && session !== null){
    sceneWindow.parent.postMessage({type:'hp:error',component,session,reason:'webgl-unavailable'},'*');
  }
}

// Fail visibly before constructing expensive scene assets on unsupported devices.
// The module abort is deliberate; the wrapper receives a session-scoped reason.
export function createSceneRenderer(THREE, options, component, attachments = 3, sceneWindow = window){
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer(options);
    const gl = renderer.getContext();
    if (!gl.getExtension('EXT_color_buffer_float') ||
        gl.getParameter(gl.MAX_DRAW_BUFFERS) < attachments ||
        gl.getParameter(gl.MAX_COLOR_ATTACHMENTS) < attachments) throw new Error('Insufficient WebGL2 render target support');
    rendererDimensionLimit(renderer);
    return renderer;
  } catch (error) {
    renderer?.dispose();
    reportUnavailable(component,sceneWindow);
    throw new Error('HoloPull WebGL unavailable',{cause:error});
  }
}
