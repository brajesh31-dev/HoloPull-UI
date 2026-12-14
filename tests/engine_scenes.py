"""Engine integration: local-only Chromium, actual scenes and synthetic shader fixture."""
import functools
import http.server
import os
import re
import threading
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
THREE = Path(os.environ["HP_THREE_DIR"]).resolve()
SCENES = ["star-pull", "toggle", "dropzone", "claw", "loader", "plunger"]
PREFIX = "https://cdn.jsdelivr.net/npm/three@0.170.0/"

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}"

def route_request(route):
    url = route.request.url
    if url.startswith(BASE + "/"):
        route.continue_()
        return
    if url.startswith(PREFIX):
        path = (THREE / urlsplit(url).path.split("/three@0.170.0/", 1)[1]).resolve()
        if path.is_relative_to(THREE) and path.is_file():
            route.fulfill(status=200, content_type="text/javascript", path=str(path),
                          headers={"Access-Control-Allow-Origin": "*"})
            return
    route.abort()

def new_context(browser):
    context = browser.new_context(viewport={"width": 320, "height": 480},
                                  reduced_motion="reduce", device_scale_factor=2)
    context.route("**/*", route_request)
    return context

def check_shader(browser):
    context = new_context(browser)
    try:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if re.search(r"THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false", msg.text) else None)
        page.goto(BASE + "/tests/fixtures/webgl.html")
        result = page.evaluate("""async () => {
          const THREE = await import('three');
          const {InkPipeline, toonMat} = await import('/engine/holopull-engine.js');
          const {createSceneRenderer, resizeSceneRenderer} = await import('/engine/webgl-lifecycle.js');
          const canvas = document.querySelector('canvas');
          const renderer = createSceneRenderer(THREE, {canvas, alpha:true, antialias:false}, 'fixture');
          resizeSceneRenderer(renderer,96,96,1);
          const pipe = new InkPipeline(renderer,{ss:1.6,scissor:false});
          const scene = new THREE.Scene();
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,1.2),toonMat({color:'#ff5268'}));
          scene.add(mesh);
          const camera = new THREE.PerspectiveCamera(45,1,.1,50);
          camera.position.z = 4;
          const target = new THREE.WebGLRenderTarget(96,96);
          const draw = () => {
            renderer.setRenderTarget(target);
            renderer.setClearColor(0,0);
            renderer.clear();
            pipe.render(scene,camera);
            const pixels = new Uint8Array(96*96*4);
            renderer.readRenderTargetPixels(target,0,0,96,96,pixels);
            let occupied=0;
            for(let i=3;i<pixels.length;i+=4)if(pixels[i]>8)occupied++;
            const center=Array.from(pixels.slice((48*96+48)*4,(48*96+48)*4+4));
            return {occupied,center};
          };
          pipe.resize(96,96);
          const first=draw(), second=draw();
          pipe.resize(128,128);
          const resized=draw();
          renderer.setRenderTarget(null);
          target.dispose(); pipe.dispose(); pipe.dispose();
          mesh.geometry.dispose(); mesh.material.dispose(); renderer.dispose();
          return {first,second,resized};
        }""")
        assert result["first"] == result["second"], result
        for value in result.values():
            assert 0 < value["occupied"] < 96*96, result
            assert value["center"][3] > 8 and max(value["center"][:3]) > 0, result
        assert not errors, errors
        print("Shared ink shader produced stable, nonempty output before and after resize:", result, flush=True)
    finally:
        context.close()

def check_scene(browser, slug):
    context = new_context(browser)
    try:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if re.search(r"THREE.WebGLProgram: Shader Error|VALIDATE_STATUS false", msg.text) else None)
        # Three.js resets renderer.info.render.calls on each render() call.
        # A final empty FX pass can report zero despite earlier successful draws.
        # Count actual nonempty draw submissions per WebGL context instead.
        page.add_init_script("""(() => {
          window.__hpMeasure=true;
          const counts=new WeakMap();
          window.__hpDrawCount=gl=>counts.get(gl)||0;
          for(const [name,countIndex,instanceIndex] of [
            ['drawArrays',2,null],['drawElements',1,null],
            ['drawArraysInstanced',2,3],['drawElementsInstanced',1,4]
          ]){
            const original=WebGL2RenderingContext.prototype[name];
            WebGL2RenderingContext.prototype[name]=function(...args){
              const result=original.apply(this,args);
              if(args[countIndex]>0 && (instanceIndex===null||args[instanceIndex]>0) && !this.isContextLost())
                counts.set(this,(counts.get(this)||0)+1);
              return result;
            };
          }
        })()""")
        page.goto(BASE + "/" + slug + "/index.html?hp-muted=1")
        page.wait_for_function("window.__ready && window.__hpReadMetrics && __hpReadMetrics().scheduler.callbacks >= 3 && __hpReadMetrics().renderers.some(r=>r.frame>0)",timeout=60000)
        if slug == "star-pull":
            page.wait_for_function("window.__ready > 0",timeout=60000)
            # Star Pull intentionally skips the idle hero canvas, and freezes the
            # machine behind the prize unless the tray capsule is visible.
            # Use its existing deterministic scene controls to activate both.
            page.evaluate("()=>{window.__showCapsule(3,false);window.__showTrayBall(3);}")
        result = page.evaluate("""async slug => {
          const read=()=>window.__hpReadMetrics();
          const initial=read();
          const expected=slug==='star-pull'?2:1;
          if(initial.context.canvases!==expected || initial.renderers.length!==expected)throw Error('context inventory mismatch');
          if(initial.renderers.some(r=>r.width<=0||r.height<=0||Math.max(r.width,r.height)>4096||r.width*r.height>8388608))throw Error('drawing buffer exceeded limit');
          const contexts=initial.renderers.map(r=>{
            const canvas=document.getElementById(r.canvasId);
            const gl=canvas.getContext('webgl2'), ext=gl?.getExtension('WEBGL_lose_context');
            if(!ext)throw Error('loss extension missing for '+r.canvasId);
            return {canvas,gl,ext};
          });
          const draws=()=>contexts.map(({gl})=>window.__hpDrawCount(gl));
          const sleep=ms=>new Promise(r=>setTimeout(r,ms));
          const until=async predicate=>{
            const end=performance.now()+20000;
            while(!predicate()){if(performance.now()>end)throw Error('frame or state timeout: '+JSON.stringify({metrics:read(),draws:draws()}));await sleep(30);}
          };
          const event=(canvas,name)=>new Promise((resolve,reject)=>{
            const timer=setTimeout(()=>reject(Error(name+' timeout')),20000);
            canvas.addEventListener(name,()=>{clearTimeout(timer);resolve();},{once:true});
          });
          // Drain queued shader and draw work before simulating a device reset.
          const settle=()=>contexts.forEach(({gl})=>gl.finish());
          const started=draws();
          await until(()=>draws().every((n,i)=>n>started[i]));
          for(let cycle=0;cycle<2;cycle++){
            settle();
            for(const {canvas,ext} of contexts){
              const lost=event(canvas,'webglcontextlost');ext.loseContext();await lost;
            }
            const stopped=read().scheduler.callbacks;
            const before=draws();
            await sleep(200);
            if(read().context.lost!==expected||!read().scheduler.paused||read().scheduler.pending||read().scheduler.callbacks!==stopped||draws().some((n,i)=>n!==before[i]))throw Error('scheduler or GPU draws ran during context loss');
            for(let i=0;i<contexts.length;i++){
              const {canvas,gl,ext}=contexts[i];
              const restored=event(canvas,'webglcontextrestored');ext.restoreContext();await restored;
              if(gl.isContextLost())throw Error('context did not restore');
              if(i+1<contexts.length){
                await sleep(100);
                if(!read().scheduler.paused||read().scheduler.callbacks!==stopped)throw Error('premature dual-context resume');
              }
            }
            await until(()=>read().context.lost===0&&!read().scheduler.paused&&read().scheduler.callbacks>stopped+1&&draws().every((n,i)=>n>before[i]));
          }
          settle();
          const recovered=read(), recoveredDraws=draws();
          dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}));
          const stopped=read().scheduler.callbacks;
          await sleep(150);
          if(!read().scheduler.disposed||read().scheduler.pending||read().scheduler.callbacks!==stopped||!read().context.disposed||draws().some((n,i)=>n!==recoveredDraws[i]))throw Error('disposal failed');
          return {contexts:expected,cycles:2,initial:initial.scheduler.callbacks,recovered:recovered.scheduler.callbacks,draws:recoveredDraws,disposed:read().scheduler.disposed};
        }""", slug)
        assert not errors, (slug, errors)
        print("Real scene context recovery:", slug, result, flush=True)
    finally:
        context.close()

def check_fallback(browser):
    context = new_context(browser)
    try:
        context.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(kind,...args){
            if(kind==='webgl2'||kind==='webgl'||kind==='experimental-webgl')return null;
            return original.call(this,kind,...args);
          };""")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(BASE + "/tests/fixtures/components.html")
        page.wait_for_function("window.hpLoaded===true")
        page.evaluate("""()=>{window.el=document.createElement('holopull-toggle');
            document.getElementById('mount').append(el);}""")
        page.wait_for_function("el.state==='error' && el.getSnapshot().reason==='webgl-unavailable'",timeout=20000)
        assert page.get_by_role("button",name="Retry demo").is_visible()
        page.goto(BASE + "/toggle/index.html")
        assert page.get_by_role("alert").filter(has_text="This 3D demo needs WebGL 2").is_visible()
        assert errors and all("HoloPull WebGL unavailable" in e for e in errors), errors
        print("Unsupported WebGL: explicit wrapper error and standalone alert passed",flush=True)
    finally:
        context.close()

try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
        check_shader(browser)
        for slug in SCENES:
            check_scene(browser,slug)
        check_fallback(browser)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
