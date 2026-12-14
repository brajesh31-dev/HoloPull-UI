import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameScheduler, createResourceCache, onSceneExit, collectModelResources, disposeModelResources, createLatestTimer, captureRendererState } from '../engine/interaction.js';
import { bindWebGLContexts, computeRenderScale, resizeSceneRenderer, rendererDimensionLimit, MAX_DRAWING_PIXELS } from '../engine/webgl-lifecycle.js';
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


test('latest timer ignores replaced and canceled callbacks, even if delivered late',()=>{
  let id=0;
  const callbacks=new Map(), canceled=[], seen=[];
  const timer=createLatestTimer(fn=>{callbacks.set(++id,fn);return id;}, n=>canceled.push(n));
  timer.schedule(()=>seen.push('old'),340);
  timer.schedule(()=>seen.push('new'),340);
  callbacks.get(1)();
  assert.deepEqual(seen,[]);
  callbacks.get(2)(); callbacks.get(2)();
  assert.deepEqual(seen,['new']);
  timer.schedule(()=>seen.push('disposed'),340);
  timer.clear(); timer.clear(); callbacks.get(3)();
  assert.deepEqual(seen,['new']); assert.deepEqual(canceled,[1,3]);
});

test('renderer state restores clear color, alpha, scissor, target, face and mip on success and exception',()=>{
  for (const fail of [false,true]){
    const state={color:123,alpha:.6,scissor:[2,3,4,5],enabled:true,target:'caller',face:4,mip:2};
    const r={autoClear:true,getClearColor:c=>c.value=state.color,getClearAlpha:()=>state.alpha,
      getScissor:s=>s.value=[...state.scissor],getScissorTest:()=>state.enabled,
      getRenderTarget:()=>state.target,getActiveCubeFace:()=>state.face,getActiveMipmapLevel:()=>state.mip,
      setClearColor:(c,a)=>{state.color=c.value;state.alpha=a;},
      setScissor:s=>state.scissor=[...s.value],setScissorTest:v=>state.enabled=v,
      setRenderTarget:(t,f,m)=>{state.target=t;state.face=f;state.mip=m;}};
    const initial=structuredClone(state);
    const render=()=>{
      const restore=captureRendererState(r,{},{});
      try {
        Object.assign(state,{color:0,alpha:0,scissor:[1,1,8,8],enabled:false,target:'scratch',face:0,mip:0});
        r.autoClear=false;
        if(fail)throw Error('synthetic render fault');
      } finally {restore();}
    };
    if(fail)assert.throws(render,/synthetic render fault/);else render();
    assert.deepEqual(state,initial);assert.equal(r.autoClear,true);
  }
});


test('scheduler consumes a callback once even when it is delivered twice',()=>{
  const {schedule,queued,calls}=clock();
  schedule(); const cb=queued.get(1); cb(1); cb(2);
  assert.deepEqual(calls,[1]);
  assert.equal(schedule.snapshot().pending,false);
  schedule.pause(); assert.equal(schedule.snapshot().paused,true);
  schedule.resume(); queued.get(2)(3); assert.deepEqual(calls,[1,3]);
});

test('drawing-buffer scale respects DPR, dimension and area limits',()=>{
  assert.equal(computeRenderScale(420,660,2),2);
  assert.equal(computeRenderScale(6000,1000,2,4096),4096/6000);
  const dpr=computeRenderScale(3000,3000,2);
  assert.ok(3000*3000*dpr*dpr<=MAX_DRAWING_PIXELS+1e-6);
  for(const size of [0,NaN,Infinity,-1]) assert.throws(()=>computeRenderScale(size,100,2),RangeError);
});

test('renderer dimensions honor hardware and unchanged resize avoids reallocating',()=>{
  const gl={MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,getParameter(k){return k===1?[4096,2048]:4096;}};
  const calls=[];
  const renderer={capabilities:{maxTextureSize:8192},getContext:()=>gl,setDrawingBufferSize:(...args)=>calls.push(args)};
  assert.equal(rendererDimensionLimit(renderer),2048);
  assert.equal(resizeSceneRenderer(renderer,2000,1000,2),1.024);
  resizeSceneRenderer(renderer,2000,1000,2);
  assert.equal(calls.length,1);
  assert.equal(resizeSceneRenderer(renderer,420,660,2),2);
  assert.deepEqual(calls[1],[420,660,2]);
});
