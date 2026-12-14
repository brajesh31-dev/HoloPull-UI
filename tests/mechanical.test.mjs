import test from 'node:test';
import assert from 'node:assert/strict';
import { MECHANICAL_CONTROLS, normalizeMechanicalValue, describeMechanicalValue } from '../engine/mechanical-model.js';
for(const [slug,c] of Object.entries(MECHANICAL_CONTROLS))test(slug+' numeric boundaries and labels',()=>{
  assert.equal(normalizeMechanicalValue(slug,c.initial),c.initial);
  if(slug==='vault-lock'){assert.equal(normalizeMechanicalValue(slug,true),1);assert.equal(normalizeMechanicalValue(slug,false),0);}else{assert.equal(normalizeMechanicalValue(slug,-10),0);assert.equal(normalizeMechanicalValue(slug,999),c.max);assert.equal(normalizeMechanicalValue(slug,NaN),c.initial);}
  assert.equal(typeof describeMechanicalValue(slug,c.max),'string');
});
test('unknown control is rejected',()=>assert.throws(()=>normalizeMechanicalValue('__proto__',1),RangeError));

import { readFileSync } from 'node:fs';
test('every expansion route is represented in stage, playground and package',()=>{
  const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
  const stage=read('stage.html'), demo=read('demo-elements.html'), registry=JSON.parse(read('registry.json')), pkg=JSON.parse(read('package.json'));
  for(const slug of Object.keys(MECHANICAL_CONTROLS)){
    assert.ok(registry['holopull-'+slug]);
    assert.ok(stage.includes('id="tab-'+slug+'"'));
    assert.ok(demo.includes('<holopull-'+slug+' '));
    assert.ok(pkg.files.includes(slug+'/'));
  }
});
