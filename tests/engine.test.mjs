import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameScheduler, createResourceCache, onSceneExit, collectModelResources, disposeModelResources } from '../engine/interaction.js';
import { bindWebGLContexts } from '../engine/webgl-lifecycle.js';
import { prefetchAudioFiles, decodeLiveAudioFiles, liveAudioOutput, releaseLiveAudio, setMuted } from '../engine/audio-control.js';

function clock(){
  let id = 0;
  const queued = new Map(), canceled = [];
  const calls = [];
  const schedule = createFrameScheduler(t => calls.push(t), cb => { queued.set(++id,cb);return id; }, n => canceled.push(n));
  return {schedule,queued,canceled,calls};
}
test('pause/resume ignores stale callbacks and disposal is final',()=>{
  const {schedule,queued,canceled,calls}=clock();
  schedule();schedule.pause();schedule();
  assert.deepEqual(canceled,[1]);
  schedule.resume();queued.get(1)(10);
  assert.equal(schedule.snapshot().pending,true);
  queued.get(2)(20);assert.deepEqual(calls,[20]);
  schedule.dispose();schedule.resume();schedule();
  assert.equal(queued.size,2);
});
test('dual canvas loss waits for both contexts before resuming',()=>{
  const {schedule,queued,calls}=clock();
  const a=new EventTarget(),b=new EventTarget(),restored=[];
  const guard=bindWebGLContexts([a,b,a],schedule,{onRestore:c=>restored.push(c)});
  schedule();
  for(const c of [a,b]){
    const e=new Event('webglcontextlost',{cancelable:true});c.dispatchEvent(e);
    assert.equal(e.defaultPrevented,true);
  }
  queued.get(1)(10);
  assert.deepEqual(calls,[]);
  a.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(guard.snapshot().lost,1);assert.equal(queued.size,1);
  b.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(guard.snapshot().lost,0);assert.equal(queued.size,2);
  queued.get(2)(20);assert.deepEqual(calls,[20]);
  assert.deepEqual(restored,[a,b]);
  guard.dispose();guard.dispose();
  a.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
  assert.equal(guard.snapshot().lost,0);
});
test('failed restoration invalidation does not resume rendering',()=>{
  // Directly invoke the captured listener to avoid EventTarget reporting an uncaught error.
  const handlers={};
  const canvas={addEventListener:(k,f)=>handlers[k]=f,removeEventListener:k=>delete handlers[k]};
  const {schedule,queued}=clock();
  const guard=bindWebGLContexts([canvas],schedule,{onRestore:()=>{throw Error('restore');}});
  schedule();handlers.webglcontextlost({preventDefault(){}});
  assert.throws(()=>handlers.webglcontextrestored(),/restore/);
  assert.equal(guard.snapshot().lost,1);assert.equal(queued.size,1);
  guard.dispose();
});
test('permanent page exit runs once and bfcache retains resources',()=>{
  const w=new EventTarget();let count=0;
  onSceneExit(()=>count++,w);
  const pagehide=p=>Object.assign(new Event('pagehide'),{persisted:p});
  w.dispatchEvent(pagehide(true));assert.equal(count,0);
  w.dispatchEvent(pagehide(false));w.dispatchEvent(pagehide(false));assert.equal(count,1);
});
test('resource alias is disposed once even across multiple cache keys',async()=>{
  const value={};let disposed=0;
  const cache=createResourceCache({dispose:()=>disposed++});
  await cache.load('a',()=>value);await cache.load('b',()=>value);
  cache.dispose();assert.equal(disposed,1);
});
test('model traversal deduplicates shared resources and image bitmaps',()=>{
  const counts={texture:0,image:0,material:0,geometry:0,skeleton:0};
  const image={close:()=>counts.image++};
  const texture={isTexture:true,source:{data:image},dispose:()=>counts.texture++};
  const material={map:texture,uniforms:{a:{value:texture}},dispose:()=>counts.material++};
  const geometry={dispose:()=>counts.geometry++},skeleton={dispose:()=>counts.skeleton++};
  const node={material:[material,material],geometry,skeleton};
  const resources=collectModelResources({traverse:fn=>{fn(node);fn(node);}});
  disposeModelResources(resources);
  assert.deepEqual(counts,{texture:1,image:1,material:1,geometry:1,skeleton:1});
});
test('audio overlapping batches fetch each requested sample once and retry failures',async()=>{
  const owner={raw:{}};const calls=[];
  let failure=true;
  const fetcher=async url=>{
    const name=url.pathname.split('/').pop();calls.push(name);
    if(name==='b.wav'&&failure)throw Error('retry');
    return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};
  };
  const base=new URL('https://example.invalid/sounds/');
  await Promise.all([prefetchAudioFiles(owner,['a','b'],base,fetcher),prefetchAudioFiles(owner,['b','c','../escape'],base,fetcher)]);
  assert.deepEqual(calls.sort(),['a.wav','b.wav','c.wav']);
  assert.deepEqual(Object.keys(owner.raw).sort(),['a','c']);
  failure=false;await prefetchAudioFiles(owner,['b'],base,fetcher);
  assert.ok(owner.raw.b);
});
test('audio decode failure is retryable and stale context cannot install buffers',async()=>{
  let resolve;
  const ctx={state:'running',decodeAudioData:()=>new Promise(r=>resolve=r)};
  const owner={ctx,raw:{a:new ArrayBuffer(1)},buf:{},prefetch:()=>Promise.resolve()};
  const decoding=decodeLiveAudioFiles(owner);
  assert.equal(decoding,decodeLiveAudioFiles(owner));
  await new Promise(r=>setImmediate(r));
  owner.ctx={state:'running',decodeAudioData:async()=>42};
  resolve(1);await decoding;assert.deepEqual(owner.buf,{});
  await decodeLiveAudioFiles(owner);assert.equal(owner.buf.a,42);
});
test('live audio mute and release close only owned contexts',async()=>{
  let closed=0,disconnected=0;
  const gain={gain:{value:1},connect(){},disconnect(){disconnected++;}};
  const ctx={state:'running',destination:{},createGain:()=>gain,close(){closed++;this.state='closed';return Promise.resolve();}};
  assert.equal(liveAudioOutput(ctx),liveAudioOutput(ctx));
  setMuted(true);assert.equal(gain.gain.value,0);
  setMuted(false);assert.equal(gain.gain.value,1);
  releaseLiveAudio();releaseLiveAudio();
  assert.equal(closed,1);assert.equal(disconnected,1);
});
