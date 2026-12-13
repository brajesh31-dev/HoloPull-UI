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
