"""Exercise actual WebGL loss/restoration using a synthetic canvas and local modules."""
import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Handler, directory=str(root)))
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
base = f"http://127.0.0.1:{server.server_port}"
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/") else route.abort())
        page.goto(base + "/tests/fixtures/webgl.html")
        result = page.evaluate("""async () => {
          const {createFrameScheduler} = await import('/engine/interaction.js');
          const {bindWebGLContexts} = await import('/engine/webgl-lifecycle.js');
          const canvas = document.querySelector('canvas');
          const gl = canvas.getContext('webgl2');
          if (!gl) throw Error('WebGL2 unavailable');
          const ext = gl.getExtension('WEBGL_lose_context');
          if (!ext) throw Error('WEBGL_lose_context unavailable');
          let frames = 0, restores = 0;
          const schedule = createFrameScheduler(() => {
            gl.clearColor(0.1,0.2,0.3,1); gl.clear(gl.COLOR_BUFFER_BIT);
            frames++; schedule();
          });
          const guard = bindWebGLContexts([canvas],schedule,{onRestore:()=>restores++});
          const wait = (name) => new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error(name+' timeout')),10000);
            canvas.addEventListener(name,()=>{clearTimeout(timer);resolve();},{once:true});
          });
          const until = async predicate => {
            const start=performance.now();
            while(!predicate()){
              if(performance.now()-start>10000)throw Error('frame timeout');
              await new Promise(r=>setTimeout(r,20));
            }
          };
          schedule();await until(()=>frames>=2);
          const loss=wait('webglcontextlost');ext.loseContext();await loss;
          const paused=frames;
          await new Promise(r=>setTimeout(r,150));
          if(frames!==paused||guard.snapshot().lost!==1||schedule.snapshot().pending)throw Error('rendering did not pause');
          const restored=wait('webglcontextrestored');ext.restoreContext();await restored;
          await until(()=>frames>paused);
          if(guard.snapshot().lost!==0||restores!==1||gl.isContextLost())throw Error('restoration failed');
          guard.dispose();schedule.dispose();
          const stopped=frames;await new Promise(r=>setTimeout(r,100));
          if(frames!==stopped||schedule.snapshot().pending)throw Error('rendering survived disposal');
          return {frames,restores,disposed:schedule.snapshot().disposed};
        }""")
        assert result["restores"] == 1 and result["disposed"] is True, result
        assert not errors, errors
        print("Real Chromium WebGL2 context loss/restoration and cleanup passed:", result)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
