import React from 'react';
import {createRoot} from 'react-dom/client';
import {createApp,h} from 'vue';
import {html,render} from 'lit';
import {mount,unmount} from 'svelte';
import Scene from './Scene.svelte';
import '@angular/compiler';
import {Component,CUSTOM_ELEMENTS_SCHEMA} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';

const tag='holopull-orbit-dial';
const adapters={
  vanilla(target){
    target.append(document.createElement(tag));
    return ()=>target.replaceChildren();
  },
  react(target){
    const root=createRoot(target);
    root.render(React.createElement(tag));
    return ()=>root.unmount();
  },
  vue(target){
    const app=createApp({render:()=>h(tag)});
    app.mount(target);
    return ()=>app.unmount();
  },
  lit(target){
    render(html`<holopull-orbit-dial></holopull-orbit-dial>`,target);
    return ()=>render(null,target);
  },
  svelte(target){
    const scene=mount(Scene,{target});
    return ()=>unmount(scene);
  },
  async angular(){
    class Demo {}
    Component({selector:'hp-app',standalone:true,schemas:[CUSTOM_ELEMENTS_SCHEMA],
      template:'<holopull-orbit-dial></holopull-orbit-dial>'})(Demo);
    const app=await bootstrapApplication(Demo);
    return ()=>app.destroy();
  }
};

window.run=async name=>{
  const root=document.querySelector('hp-app');
  const destroy=await adapters[name](root);
  while(!root.querySelector(tag))await new Promise(requestAnimationFrame);
  const el=root.querySelector(tag);
  await el.whenReady();
  const changed=new Promise(resolve=>root.addEventListener('holopull-event',e=>resolve(e.detail),{once:true}));
  if(!el.setValue(83))throw Error(name+' command rejected');
  const detail=await changed;
  await destroy();
  return [detail.component,detail.event,detail.value,el.state,el.isConnected];
};
