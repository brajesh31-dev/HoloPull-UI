"""Local deterministic inputs, Chromium resource budgets and process timings."""
import json
import time
from playwright.sync_api import sync_playwright
from component_browser import BASE, REGISTRY, CSS, REAL, server, route_requests


def await_fence(scene):
    # Measure actual GPU command completion latency, including driver scheduling.
    return scene.evaluate("""async ()=>{
      const gl=document.getElementById(__hpReadMetrics().renderers.at(-1).canvasId).getContext('webgl2');
      const start=performance.now();
      const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      gl.flush();
      try {
        for(;;){
          const status=gl.clientWaitSync(fence,0,0);
          if(status===gl.WAIT_FAILED || performance.now()-start>15000)throw Error("GPU fence failed");
          if(status!==gl.TIMEOUT_EXPIRED)return performance.now()-start;
          await new Promise(r=>setTimeout(r,1));
        }
      } finally {gl.deleteSync(fence)}
    }""")


def benchmark(browser):
    context = browser.new_context(viewport={"width":420,"height":600}, reduced_motion="reduce")
    context.route("**/*", route_requests)
    page = context.new_page()
    page.add_init_script("window.__hpMeasure=true")
    page.goto(BASE+"/tests/fixtures/components.html")
    page.wait_for_function("window.hpLoaded")
    cdp = context.new_cdp_session(page)
    system = browser.new_browser_cdp_session()
    cdp.send("Performance.enable")

    def counters():
        cdp.send("HeapProfiler.collectGarbage")
        metrics = {x["name"]: x["value"] for x in cdp.send("Performance.getMetrics")["metrics"]}
        processes = system.send("SystemInfo.getProcessInfo")["processInfo"]
        return (metrics["TaskDuration"], sum(x["cpuTime"] for x in processes if x["type"]=="GPU"),
                metrics["JSHeapUsedSize"], metrics["Nodes"])

    for tag, meta in REGISTRY.items():
        before = counters()
        start = time.monotonic()
        page.evaluate("""async tag=>{
          window.host=document.createElement(tag);
          host.setAttribute('muted','');
          host.setAttribute('grid','');
          document.querySelector('#mount').append(host);
          await host.whenReady({timeout:60000});
        }""",tag)
        scene = page.frames[-1]
        webgl = meta["slug"] not in CSS
        if webgl:
            scene.wait_for_function("window.__ready && window.__hpReadMetrics && __hpReadMetrics().renderers.some(r=>r.frame)",timeout=60000)
        ready = time.monotonic()-start
        assert ready < 60, (tag,ready)
        result = {"tag":tag, "ready_ms":round(ready*1000)}
        if webgl:
            scene.wait_for_timeout(5500)
            snapshot = scene.evaluate("""async ()=>{
              const sample=()=>__hpReadMetrics().renderers;
              const before=sample(), t=performance.now();
              const contexts=before.map(r=>document.getElementById(r.canvasId).getContext("webgl2"));
              const draws=contexts.map(()=>0);
              let frames=0;
              const track=()=>{
                frames++;
                requestAnimationFrame(track);
              };
              requestAnimationFrame(track);
              const stamps=contexts.map(()=>-1);
              contexts.forEach((gl,i)=>{
                for(const key of ["drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced"]){
                  const original=gl[key].bind(gl);
                  gl[key]=(...args)=>{
                    if(stamps[i]!==frames){draws[i]++;stamps[i]=frames}
                    return original(...args);
                  };
                }
              });
              await new Promise(r=>setTimeout(r,1200));
              const elapsed=performance.now()-t;
              return sample().map((r,i)=>({
                draw_frames_per_second:Math.round(draws[i]*1000/elapsed),
                render_passes_per_second:Math.round((r.frame-before[i].frame)*1000/elapsed),
                textures:r.textures, geometries:r.geometries, pixels:r.width*r.height
              }));
            }""")
            assert all(r["pixels"]<=8388608 and r["textures"]<512 and r["geometries"]<2048 for r in snapshot), snapshot
            result["idle_renderers"]=snapshot
            result["gpu_fence_ms"]=await_fence(scene)
        after = counters()
        result.update(task_ms=round((after[0]-before[0])*1000),
                      gpu_process_cpu_ms=round((after[1]-before[1])*1000))
        print(json.dumps(result),flush=True)
        page.evaluate("host.remove();delete window.host")
        page.wait_for_function("!document.querySelector('#mount').childElementCount")

    for tag in ("holopull-orbit-dial","holopull-toggle"):
        samples=[]
        for cycle in range(7):
            page.evaluate("""async tag=>{
              const el=document.createElement(tag);
              document.querySelector('#mount').append(el);
              await el.whenReady({timeout:60000});
              el.remove();
              if(el.state!=='disconnected')throw Error('did not disconnect');
            }""",tag)
            page.wait_for_timeout(150)
            assert len(page.frames)==1
            samples.append(counters()[2:])
        print(tag,"post-GC heap and DOM nodes",samples,flush=True)
        assert samples[-1][0]-samples[1][0]<8*1024*1024
        assert samples[-1][1]-samples[1][1]<500
    context.close()


if __name__=="__main__":
    assert REAL
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            benchmark(browser)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
