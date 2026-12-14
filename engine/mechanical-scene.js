import { isParentCommand, announceSceneReady, postSceneEvent, onSceneExit } from './interaction.js';
import { MECHANICAL_CONTROLS, normalizeMechanicalValue, describeMechanicalValue } from './mechanical-model.js';

const slug=document.body.dataset.component;
const config=MECHANICAL_CONTROLS[slug];
const input=document.querySelector('#mechanical-input'), output=document.querySelector('#readout');
const machine=document.querySelector('.machine');
const buttons=[...document.querySelectorAll('[data-value]')];
let value=config.initial;
function update(raw,emit=true){
  const next=normalizeMechanicalValue(slug,raw), changed=next!==value;value=next;
  if(input){ if(input.type==='checkbox')input.checked=!!value;else input.value=String(value); }
  const description=describeMechanicalValue(slug,value);
  output.textContent=description;
  machine.style.setProperty('--fraction',String(value/config.max));
  machine.style.setProperty('--position',String(value));
  machine.dataset.value=String(value);
  for(const button of buttons)button.setAttribute('aria-pressed',String(Number(button.dataset.value)===value));
  if(emit&&changed)postSceneEvent(slug,'change',{value,...(slug==='vault-lock'?{locked:!!value}:{}),label:description});
}
input?.addEventListener('input',()=>update(input.type==='checkbox'?input.checked:input.value));
for(const button of buttons)button.addEventListener('click',()=>update(button.dataset.value));
for(const button of document.querySelectorAll('[data-step]'))button.addEventListener('click',()=>update(value+Number(button.dataset.step)));
const message=e=>{if(isParentCommand(e)&&e.data.type==='hp:mechanical')update(e.data.value);};
window.addEventListener('message',message);
onSceneExit(()=>window.removeEventListener('message',message));
update(value,false);announceSceneReady(slug);
