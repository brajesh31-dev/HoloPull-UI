// Per-scene live audio master; never creates an AudioContext or changes offline exports.
import { isParentCommand } from './interaction.js';
let muted = typeof location !== 'undefined' && new URLSearchParams(location.search).get('hp-muted') === '1';
const outputs = new Map();
const soundControls = new Set();
function refreshSoundDescriptions(){
  for (const button of soundControls) button.setAttribute('aria-description', muted ? 'Sound is muted by the embedding page. This button controls local sound preference.' : 'Enable or disable sound in this scene.');
}
export function describeSoundControl(button){
  soundControls.add(button); refreshSoundDescriptions();
}
export function isMuted(){ return muted; }
export function setMuted(value){
  muted = value === true;
  refreshSoundDescriptions();
  for (const [ctx, node] of outputs) {
    if (ctx.state === 'closed') { outputs.delete(ctx); continue; }
    node.gain.value = muted ? 0 : 1;
  }
}
export function liveAudioOutput(ctx){
  if (!outputs.has(ctx)){
    const node = ctx.createGain();
    node.gain.value = muted ? 0 : 1;
    node.connect(ctx.destination);
    outputs.set(ctx,node);
  }
  return outputs.get(ctx);
}
if (typeof window !== 'undefined'){
  window.addEventListener('message', e => {
    if (isParentCommand(e) && e.data.type === 'hp:mute' && typeof e.data.muted === 'boolean') setMuted(e.data.muted);
  });
  window.addEventListener('pagehide', e => {
    if (!e.persisted) { soundControls.clear(); releaseLiveAudio(); }
  });
}

/** Release per-context output nodes and close live audio without affecting bfcache. */
export function releaseLiveAudio(){
  const owned = [...outputs];
  outputs.clear();
  for (const [ctx, node] of owned) {
    try { node.disconnect(); } catch {}
    if (ctx.state === 'closed') continue;
    try { Promise.resolve(ctx.close?.()).catch(()=>{}); } catch {}
  }
}

/** Coalesce concurrent fetches; keep successful audio and retry missing files on demand. */
export function prefetchAudioFiles(owner, names, baseUrl, fetchFile = fetch){
  // Coalesce by sample, not by the first caller's requested list.
  const pending = owner._pendingAudio ||= new Map();
  return Promise.all([...new Set(names)].map(name => {
    if (Object.hasOwn(owner.raw, name)) return Promise.resolve();
    if (pending.has(name)) return pending.get(name);
    const promise = Promise.resolve().then(async () => {
      if (typeof name !== 'string' || !/^[a-z0-9-]+$/i.test(name)) return;
      const response = await fetchFile(new URL(name + '.wav', baseUrl));
      if (response.ok) owner.raw[name] = await response.arrayBuffer();
    }).catch(() => {}).finally(() => pending.delete(name));
    pending.set(name, promise);
    return promise;
  })).then(() => undefined);
}

/** Decode each successful sample once, with retry on the next explicit unlock. */
export function decodeLiveAudioFiles(owner){
  if (owner._decodePromise) return owner._decodePromise;
  if (!owner.ctx || owner.ctx.state === 'closed') return Promise.resolve();
  const ctx = owner.ctx;
  owner._decodePromise = Promise.resolve().then(() => owner.prefetch()).then(() =>
    Promise.all(Object.entries(owner.raw).map(async ([name, bytes]) => {
      if (owner.ctx !== ctx || ctx.state === 'closed' || Object.hasOwn(owner.buf, name)) return;
      try {
        const decoded = await ctx.decodeAudioData(bytes.slice(0));
        if (owner.ctx === ctx && ctx.state !== 'closed') owner.buf[name] = decoded;
      } catch {}
    }))
  ).finally(() => { owner._decodePromise = null; });
  return owner._decodePromise;
}

// Bound concurrent one-shot samples per live context. Offline exports retain their full score.
const voices = new WeakMap();
export const MAX_LIVE_SAMPLES = 32;
export function startSample(ctx, source, when) {
  if (typeof ctx.startRendering === 'function') return source.start(when);
  if (!voices.has(ctx)) voices.set(ctx, new Set());
  const active = voices.get(ctx);
  const release = () => {
    active.delete(source);
    source.disconnect();
  };
  source.addEventListener('ended', release, {once:true});
  source.start(when);
  active.add(source);
  if (active.size > MAX_LIVE_SAMPLES) {
    const oldest = active.values().next().value;
    active.delete(oldest);
    oldest.stop();
    oldest.disconnect();
  }
}
