import { HoloPullElement, HOLOPULL_COMPONENTS } from 'holopull';
for (const tag of Object.keys(HOLOPULL_COMPONENTS) as (keyof typeof HOLOPULL_COMPONENTS)[]) {
  const control:HoloPullElement=document.createElement(tag);
  control.addEventListener('holopull-event',({detail})=>{
    if(detail.component==='toggle') detail.checked.valueOf();
    if(detail.component==='star-pull') detail.stars.toFixed();
  });
}
const toggle=document.createElement('holopull-toggle');
toggle.toggle(true);
// @ts-expect-error string is not a switch state
toggle.toggle('yes');
// @ts-expect-error command belongs to another scene
toggle.pull(3);
