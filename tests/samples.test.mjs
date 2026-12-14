import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startSample,MAX_LIVE_SAMPLES} from '../engine/audio-control.js';

test('one-shot samples are bounded per live context and release on completion',()=>{
  const ctx={};
  const make=()=>Object.assign(new EventTarget(),{
    start(t){this.t=t}, stop(){this.stopped=true}, disconnect(){this.released=true}
  });
  const samples=Array.from({length:MAX_LIVE_SAMPLES+1}, make);
  for(const s of samples) startSample(ctx,s,2);
  assert.equal(samples[0].stopped,true);
  assert.equal(samples[0].released,true);
  samples[1].dispatchEvent(new Event('ended'));
  assert.equal(samples[1].released,true);
  startSample(ctx,make(),1);
  assert.equal(samples[2].stopped,undefined);
  const offline={startRendering(){}};
  const first=make();
  startSample(offline,first,0);
  for(let i=0;i<100;i++) startSample(offline,make(),i);
  assert.equal(first.stopped,undefined);
});
