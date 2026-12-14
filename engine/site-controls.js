// Master mute shared by the stage and playground.
const mute = document.getElementById('masterMute');
if (mute){
  let muted = false;
  const syncFrame = frame => {
    if (!(frame instanceof HTMLIFrameElement)) return;
    try {
      const origin = new URL(frame.src, location.href).origin;
      if (origin !== 'null') frame.contentWindow?.postMessage({type:'hp:mute',muted},origin);
    } catch {}
  };
  const apply = () => {
    mute.setAttribute('aria-pressed',String(muted));
    mute.textContent = muted ? 'Unmute scenes' : 'Mute scenes';
    document.querySelectorAll('iframe').forEach(syncFrame);
    for (const element of document.querySelectorAll('[id^="el"]')) {
      if (typeof element.setMuted === 'function') element.setMuted(muted);
    }
  };
  mute.addEventListener('click',()=>{ muted=!muted; apply(); });
  document.addEventListener('load',e=>syncFrame(e.target),true);
  document.addEventListener('holopull-state',e=>{ if(e.detail.state==='ready') e.target.setMuted?.(muted); });
  apply();
}
