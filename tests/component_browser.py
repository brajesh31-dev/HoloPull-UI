"""Browser contract tests. Six protocol doubles and eight real CSS scenes, or all real scenes.
No screenshots, artifacts, or external network requests are produced by the tests.
"""
import functools
import hashlib
import struct
import http.server
import json
import os
import re
import sys
import threading
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = json.loads((ROOT / "registry.json").read_text())
COMMANDS = {
    "star-pull": ("pull", [99], {"type": "hp:pull", "stars": 5}),
    "toggle": ("toggle", [True], {"type": "hp:toggle", "checked": True}),
    "dropzone": ("reset", [], {"type": "hp:reset"}),
    "claw": ("shuffle", [], {"type": "hp:shuffle"}),
    "loader": ("reload", [], {"type": "hp:reload"}),
    "plunger": ("launch", [-2], {"type": "hp:launch", "power": 0.15}),
    "orbit-dial": ("setValue", [99], {"type": "hp:orbit", "value": 99}),
    "prism-meter": ("setLevel", [99], {"type": "hp:prism", "value": 99}),
    "piston-slider": ("setValue", [75], {"type": "hp:mechanical", "value": 75}),
    "turbine-dial": ("setValue", [75], {"type": "hp:mechanical", "value": 75}),
    "gear-stepper": ("setValue", [8], {"type": "hp:mechanical", "value": 8}),
    "vault-lock": ("setLocked", [True], {"type": "hp:mechanical", "value": 1}),
    "signal-lever": ("setPosition", [2], {"type": "hp:mechanical", "value": 2}),
    "capsule-carousel": ("setIndex", [4], {"type": "hp:mechanical", "value": 4}),
}

class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass

server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Handler, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}"
REAL = "--real" in sys.argv
MOTION = "--motion" in sys.argv
MECHANICAL = ["piston-slider","turbine-dial","gear-stepper","vault-lock","signal-lever","capsule-carousel"]
CSS = {"orbit-dial", "prism-meter", *MECHANICAL}
THREE = Path(os.environ["HP_THREE_DIR"]).resolve() if REAL else None

def route_requests(route):
    url = route.request.url
    if url.startswith(BASE + "/"):
        path = urlsplit(url).path
        match = re.fullmatch(r"/([a-z-]+)/index\.html", path)
        if not REAL and match and match[1] in COMMANDS and match[1] not in CSS:
            slug = match[1]
            meta = next(v for v in REGISTRY.values() if v["slug"] == slug)
            body = """<!doctype html><title>Protocol test double</title><script type="module">
import {announceSceneReady,postSceneEvent,isParentCommand} from '/engine/interaction.js';
const slug = %s, eventName = %s, expected = %s;
window.commands=[];
window.addEventListener('message', e=>{
 if (!isParentCommand(e))return;
 window.commands.push(e.data);
 if(e.data.type===expected)postSceneEvent(slug,eventName,{value:7,nested:{value:8}});
});
setTimeout(()=>announceSceneReady(slug),120);
</script>""" % (json.dumps(slug), json.dumps(meta["event"]), json.dumps(COMMANDS[slug][2]["type"]))
            route.fulfill(status=200, content_type="text/html", body=body)
        else:
            route.continue_()
        return
    prefix = "https://cdn.jsdelivr.net/npm/three@0.187.0/"
    if REAL and url.startswith(prefix):
        path = (THREE / urlsplit(url).path.split("/three@0.187.0/", 1)[1]).resolve()
        if path.is_relative_to(THREE) and path.is_file():
            route.fulfill(status=200, content_type="text/javascript", path=str(path),
                          headers={"Access-Control-Allow-Origin": "*"})
            return
    route.abort()

def capture_frame(page, slug, state):
    # Capture rendered browser pixels in memory, without uploading any artwork.
    png = page.screenshot(timeout=30000)
    assert png[:8] == b"\x89PNG\r\n\x1a\n"
    width,height = struct.unpack(">II",png[16:24])
    assert width > 0 and height > 0 and len(png) > 1000
    print("Motion frame:",slug,state,f"{width}x{height}",hashlib.sha256(png).hexdigest(),flush=True)

def run_component(browser, tag, meta):
    slug = meta["slug"]
    method, args, expected = COMMANDS[slug]
    context = browser.new_context(viewport={"width": 420, "height": 660},
                                  reduced_motion="no-preference" if MOTION else "reduce")
    context.route("**/*", route_requests)
    page = context.new_page()
    if MOTION: page.add_init_script('window.__hpMeasure=true')
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(BASE + "/tests/fixtures/components.html")
        page.wait_for_function("window.hpLoaded===true")
        setup = page.evaluate("""({tag,method,args})=>{
          const el=document.createElement(tag);
          el.setAttribute('muted','');
          el.setAttribute('height','520');
          window.events=[];window.nativeEvents=[];
          el.addEventListener('holopull-event',e=>events.push(structuredClone(e.detail)));
          el.addEventListener(%s,e=>{
            nativeEvents.push(structuredClone(e.detail));
            if(e.detail.nested)e.detail.nested.value=-99;
          });
          const early=el[method](...args);
          document.getElementById('mount').append(el);window.el=el;
          return {early,loading:el.state,title:el.shadowRoot.querySelector('iframe').title};
        }""".replace("%s", json.dumps(meta["event"])), {"tag": tag, "method": method, "args": args})
        assert setup["early"] is False and setup["loading"] == "loading" and setup["title"], setup
        page.evaluate("async()=>{await el.whenReady({timeout:30000});}")
        assert page.evaluate("el.ready && el.getAttribute('aria-busy')==='false'")
        frame = page.frame_locator("iframe")
        if REAL:
            scene_a11y = page.frames[-1]
            focusables = scene_a11y.evaluate("""()=>Array.from(document.querySelectorAll('button,input:not([type=hidden]),[tabindex="0"]')).filter(e=>!e.disabled&&!e.closest('[inert]')&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({name:e.getAttribute('aria-label')||e.labels?.[0]?.textContent||e.textContent||e.getAttribute('aria-labelledby')||'',tag:e.tagName,id:e.id}))""")
            assert focusables and all(x["name"].strip() for x in focusables), (slug,focusables)
            if slug in ("dropzone","claw","loader","plunger"):
                sound = frame.get_by_role("button",name="Scene sound",exact=True)
                assert sound.get_attribute("aria-pressed") == "true"
                assert "embedding page" in sound.get_attribute("aria-description")
                sound.focus()
                sound.press("Space")
                assert sound.get_attribute("aria-pressed") == "false"
                assert sound.evaluate("e=>getComputedStyle(e).outlineStyle!=='none'")
                sound.press("Space")
                assert sound.get_attribute("aria-pressed") == "true"
                page.evaluate("el.setMuted(false)")
                scene_a11y.wait_for_function("!document.getElementById('soundBtn').getAttribute('aria-description').includes('embedding page')")
                page.evaluate("el.setMuted(true)")
                scene_a11y.wait_for_function("document.getElementById('soundBtn').getAttribute('aria-description').includes('embedding page')")
            print("Accessibility names and local/master sound state passed:",slug,flush=True)
        if MOTION:
            if slug not in CSS:
                scene = page.frames[-1]
                scene.wait_for_function("typeof window.__hpMotion==='function'")
                if slug == "star-pull":
                    scene.wait_for_function("window.__ready > 0", timeout=30000)
                scene.wait_for_function("!__hpMotion().reduced")
                normal = scene.evaluate("__hpMotion()")
                scene.wait_for_function("v=>Math.abs(__hpMotion().yaw-v.yaw)+Math.abs(__hpMotion().pitch-v.pitch)>0.0001", arg=normal)
                page.emulate_media(reduced_motion="reduce")
                scene.wait_for_function("__hpMotion().reduced")
                page.wait_for_timeout(600)
                reduced = scene.evaluate("__hpMotion()")
                page.wait_for_timeout(300)
                settled = scene.evaluate("__hpMotion()")
                assert abs(reduced["yaw"]-settled["yaw"])+abs(reduced["pitch"]-settled["pitch"]) < 0.002, (slug,reduced,settled)
                page.emulate_media(reduced_motion="no-preference")
                scene.wait_for_function("!__hpMotion().reduced")
                print("Live motion preference and idle pose passed:",slug,flush=True)
            capture_frame(page, slug, "initial")
        if slug in MECHANICAL:
            assert page.evaluate("({method,args})=>el[method](...args)", {"method":method,"args":args}) is True
            page.wait_for_function("events.length===1")
            assert page.evaluate("el.lastDetail.value") == expected["value"]
            assert page.evaluate("({method,args})=>el[method](...args)", {"method":method,"args":args}) is True
            page.wait_for_timeout(100)
            assert page.evaluate("events.length") == 1
            if slug == "vault-lock":
                control = frame.get_by_role("checkbox")
                assert control.is_checked()
                control.focus(); control.press("Space")
                page.wait_for_function("events.length===2 && el.lastDetail.locked===false")
            elif slug in ("signal-lever","capsule-carousel"):
                button=frame.locator('button[data-value="0"]')
                button.focus(); button.press("Enter")
                page.wait_for_function("events.length===2 && el.lastDetail.value===0")
                assert button.get_attribute("aria-pressed") == "true"
            else:
                control=frame.get_by_role("slider")
                control.focus();control.press("ArrowLeft")
                page.wait_for_function("events.length===2")
                assert page.evaluate("el.lastDetail.value") == expected["value"]-1
            duration = frame.locator(".machine").evaluate("(el)=>getComputedStyle(el.querySelector('.piece')).transitionDuration")
            assert (duration != "0s") if MOTION else (duration == "0s")
        elif slug in CSS:
            assert page.evaluate("el." + method + "(99)") is True
            frame.locator("#level").evaluate("node=>new Promise(resolve=>{const until=()=>node.value==='99'?resolve():setTimeout(until,10);until()})")
            page.wait_for_function("events.length===1")
            assert page.evaluate("el.lastDetail.value") == 99
            assert page.evaluate("el." + method + "(99)") is True
            page.wait_for_timeout(100)
            assert page.evaluate("events.length") == 1
            frame.locator("#level").focus()
            frame.locator("#level").press("ArrowLeft")
            page.wait_for_function("events.length===2 && el.lastDetail.value===98")
            frame.get_by_role("button", name="Set value to 0").click()
            page.wait_for_function("el.lastDetail.value===0")
            assert frame.locator("#level").input_value() == "0"
            assert frame.get_by_role("button", name="Set value to 0").get_attribute("aria-pressed") == "true"
        elif not REAL:
            assert page.evaluate("({method,args})=>el[method](...args)", {"method":method,"args":args}) is True
            page.wait_for_function("events.length===1")
            actual = frame.locator("body").evaluate("()=>window.commands.find(c=>c.type===" + json.dumps(expected["type"]) + ")")
            assert actual == expected, (slug, actual, expected)
            assert page.evaluate("el.lastDetail.nested.value") == 8
            assert page.evaluate("events[0].nested.value") == 8
            assert page.evaluate("(()=>{const d=el.lastDetail;d.nested.value=0;return el.lastDetail.nested.value})()") == 8
        else:
            # Real scenes: exercise the public commands and genuine semantic completions.
            scene = page.frames[-1]
            assert frame.locator("canvas").count() >= 1
            if slug == "toggle":
                switch = frame.get_by_role("switch")
                switch.focus(); switch.press("Space")
                page.wait_for_function("el.lastDetail?.checked===true")
                assert switch.get_attribute("aria-checked") == "true"
                assert page.evaluate("el.toggle(true)") is True
                page.wait_for_timeout(200)
                assert page.evaluate("events.length") == 1
                assert page.evaluate("el.toggle(false)") is True
                page.wait_for_function("events.length===2 && el.lastDetail.checked===false")
                assert switch.get_attribute("aria-checked") == "false"
                assert page.evaluate("el.lastDetail.sticker===null")
            elif slug == "dropzone":
                assert frame.get_by_role("button", name="Browse Your File").is_visible()
                assert page.evaluate("el.reset()") is True
                scene.wait_for_function("__state().phase==='empty'")
                fixture = {"name":"phase-e-fixture.txt","mimeType":"text/plain","buffer":b"synthetic local test file"}
                frame.locator("#fileInput").set_input_files(fixture)
                page.wait_for_function("events.length===1 && el.lastDetail?.name==='phase-e-fixture.txt'",timeout=90000)
                assert page.evaluate("el.lastDetail.tier>=1 && el.lastDetail.tier<=5")
                assert page.evaluate("el.reset()") is True
                scene.wait_for_function("__state().phase==='empty' && __state().itemName===null")
                assert page.evaluate("events.length") == 1
                frame.locator("#fileInput").set_input_files(fixture)
                page.wait_for_function("events.length===2 && el.lastDetail?.name==='phase-e-fixture.txt'",timeout=90000)
            elif slug == "claw":
                assert frame.get_by_role("button", name="Choose mascot").is_visible()
                assert page.evaluate("el.shuffle()") is True
                scene.wait_for_function("__state().phase==='idle' && __state().selectedSlot===-1")
                assert page.evaluate("el.selectSlot(99)") is True
                page.wait_for_function("events.length===1 && el.lastDetail?.slot===4",timeout=90000)
                assert page.evaluate("typeof el.lastDetail.id==='string' && el.lastDetail.tier>=1 && el.lastDetail.tier<=5")
                assert frame.locator('button[data-slot="4"]').get_attribute("aria-pressed") == "true"
                assert page.evaluate("el.shuffle()") is True
                scene.wait_for_function("__state().phase==='idle' && __state().selectedSlot===-1 && !__state().prizeActive")
                assert page.evaluate("events.length") == 1
                assert page.evaluate("el.selectSlot('invalid')") is True
                page.wait_for_function("events.length===2 && el.lastDetail?.slot===0",timeout=90000)
                assert frame.locator('button[data-slot="0"]').get_attribute("aria-pressed") == "true"
            elif slug == "loader":
                assert frame.get_by_role("progressbar").get_attribute("aria-valuemin") == "0"
                assert page.evaluate("()=>{events.length=0;nativeEvents.length=0;return el.reload();}") is True
                page.wait_for_function("events.length===1 && el.lastDetail?.items?.length===5",timeout=90000)
                assert page.evaluate("el.lastDetail.items.every(x=>typeof x.id==='string' && x.tier>=1 && x.tier<=5)")
                assert page.evaluate("el.reload()") is True
                page.wait_for_function("events.length===2 && el.lastDetail?.items?.length===5",timeout=90000)
            elif slug == "plunger":
                assert frame.get_by_role("slider",name="Spring Plunger power").is_visible()
                assert page.evaluate("el.launch(-2)") is True
                scene.wait_for_function("__state().phase==='stalling'")
                scene.wait_for_function("__state().phase==='ready'")
                assert page.evaluate("events.length") == 0
                assert frame.locator("#plungerAnnouncement").text_content() == "Ready to charge"
                assert page.evaluate("()=>el.launch(99)&&el.launch(-2)") is True
                page.wait_for_function("events.length===1 && el.lastDetail?.power===1",timeout=90000)
                scene.wait_for_function("__state().phase==='ready' && !__state().breechReloadPending")
                assert page.evaluate("el.launch('invalid')") is True
                page.wait_for_function("events.length===2 && el.lastDetail?.power===0.95",timeout=90000)
            elif slug == "star-pull":
                assert frame.get_by_role("group",name="How'd we do? Rate your order").count() == 1
                scene = page.frames[-1]
                scene.wait_for_function("window.__ready > 0", timeout=30000)
                chosen = scene.evaluate("window.__catalog[window.__catalog.length-1].id")
                sticker_url = BASE + "/stickers/" + chosen + ".webp"
                context.route(sticker_url, lambda route: route.abort())
                scene.evaluate("id=>window.__pullToy(id)", chosen)
                assert frame.locator("#pull-error").is_visible()
                assert not frame.locator("#stars").evaluate("e=>e.classList.contains('locked')")
                assert page.evaluate("events.length") == 0
                context.unroute(sticker_url)
                scene.evaluate("id=>window.__pullToy(id)", chosen)
                page.wait_for_function("el.lastDetail?.id===" + json.dumps(chosen), timeout=30000)
                assert not frame.locator("#pull-error").is_visible()
                assert page.evaluate("events.length") == 1
                print("Star Pull failed asset recovery and successful retry passed",flush=True)
                frame.locator("#again").click()
                scene.wait_for_function("!document.getElementById('stars').classList.contains('locked')")
                assert page.evaluate("el.pull(-1)") is True
                page.wait_for_function("events.length===2",timeout=90000)
                assert page.evaluate("el.lastDetail.stars>=1 && el.lastDetail.stars<=5")
            page.wait_for_timeout(200)
            assert page.evaluate("events.length===nativeEvents.length")
        if MOTION:
            capture_frame(page, slug, "completed")
        # Check failure, rejection, retry and disconnect for the protocol doubles and CSS controls.
        if not REAL or slug in CSS:
            state = page.evaluate("""()=>{
              el.setAttribute('base','javascript:invalid');
              return {state:el.state,reason:el.getSnapshot().reason,ready:el.ready};
            }""")
            assert state == {"state":"error","reason":"invalid-scene-base","ready":False}
            assert page.get_by_role("button",name="Retry demo").is_visible()
            assert page.evaluate("({method,args})=>el[method](...args)", {"method":method,"args":args}) is False
            page.evaluate("el.removeAttribute('base')")
            page.evaluate("async()=>{await el.whenReady({timeout:30000});}")
            page.evaluate("el.remove()")
            assert page.evaluate("el.state==='disconnected' && !el.ready")
        # Every wrapper also receives a fresh session after hard reset and reconnect.
        if REAL and slug not in CSS:
            session = page.evaluate("el.getSnapshot().session")
            assert page.evaluate("el.resetFrame()") is True
            page.evaluate("async()=>{await el.whenReady({timeout:30000});}")
            assert page.evaluate("el.getSnapshot().session") > session
            page.evaluate("el.remove()")
            assert page.evaluate("el.state==='disconnected' && !el.ready && el.lastDetail===null")
            page.evaluate("document.getElementById('mount').append(el)")
            page.evaluate("async()=>{await el.whenReady({timeout:30000});}")
            assert page.evaluate("el.ready && el.getSnapshot().session") > session
        assert not errors, (slug, errors)
        print(("Real" if REAL or slug in CSS else "Protocol") + " component passed: " + slug, flush=True)
    finally:
        context.close()

def verify_instance_isolation(browser):
    # Actual CSS controls are cheap enough to mount in pairs. The protocol doubles
    # exercise the six WebGL wrapper classes without allocating extra GPU contexts.
    context = browser.new_context(viewport={"width": 420, "height": 660}, reduced_motion="reduce")
    context.route("**/*", route_requests)
    page = context.new_page()
    try:
        page.goto(BASE + "/tests/fixtures/components.html")
        page.wait_for_function("window.hpLoaded===true")
        for tag, meta in REGISTRY.items():
            method, args, _ = COMMANDS[meta["slug"]]
            assert page.evaluate("""async ({tag,method,args})=>{
              const mount=document.getElementById('mount');
              const a=document.createElement(tag), b=document.createElement(tag);
              a.setAttribute('muted',''); b.setAttribute('muted','');
              a.setTheme('mint'); b.setTheme('invalid-theme');
              a.setAttribute('height','280'); b.setAttribute('height','280');
              mount.replaceChildren(a,b);
              window.hpPair={a,b,method,args};
              await Promise.all([a.whenReady(),b.whenReady()]);
              return a.ready && b.ready && a.getAttribute('theme')==='mint' &&
                b.getAttribute('theme')==='classic' && a[method](...args);
            }""", {"tag":tag,"method":method,"args":args})
            page.wait_for_function("hpPair.a.lastDetail!==null")
            assert page.evaluate("hpPair.b.lastDetail===null")
            assert page.evaluate("""async()=>{
              const {a,b,method,args}=hpPair;
              const old=a.getSnapshot().session;
              a.remove(); if(a[method](...args)!==false || b.state!=='ready')return false;
              document.getElementById('mount').append(a); await a.whenReady();
              return a.getSnapshot().session>old && a.lastDetail===null && b.lastDetail===null;
            }""")
            page.evaluate("document.getElementById('mount').replaceChildren()")
            print("Independent instances and reconnect passed:",tag,flush=True)
    finally:
        context.close()

def verify_expansion_navigation(browser):
    # Verify registry-driven gallery, stage deep links and real mechanical motion.
    context=browser.new_context(viewport={"width":320,"height":720},reduced_motion="no-preference")
    context.route("**/*",route_requests)
    page=context.new_page()
    try:
        page.goto(BASE+"/index.html")
        page.wait_for_function("document.querySelectorAll('.card').length === "+str(len(REGISTRY)))
        page.locator("#component-search").fill("Piston Slider")
        assert page.locator("#result-count").inner_text() == "1 demo"
        assert page.locator("#piston-slider").is_visible()
        for slug in MECHANICAL:
            page.goto(BASE+"/stage.html?c="+slug)
            assert page.locator("#tab-"+slug).get_attribute("aria-selected")=="true"
            assert "/"+slug+"/index.html" in page.locator("#stage").get_attribute("src")
        page.goto(BASE+"/tests/fixtures/components.html")
        page.wait_for_function("window.hpLoaded===true")
        page.evaluate("""async()=>{const el=document.createElement('holopull-piston-slider');
          el.setAttribute('height','440');document.querySelector('#mount').append(el);
          window.el=el;await el.whenReady();}""")
        frame=page.frame_locator("iframe")
        piece=frame.locator(".head")
        before=piece.evaluate("el=>getComputedStyle(el).transform")
        assert piece.evaluate("el=>getComputedStyle(el).transitionDuration") != "0s"
        assert page.evaluate("el.setValue(100)") is True
        page.wait_for_function("el.lastDetail?.value===100")
        page.wait_for_timeout(500)
        after=piece.evaluate("el=>getComputedStyle(el).transform")
        assert before!=after
        assert frame.locator("body").evaluate("el=>el.scrollWidth<=innerWidth")
        print("Expansion gallery, six stage deep links, normal-motion piston and narrow viewport passed",flush=True)
    finally:
        context.close()

if __name__ == "__main__":
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            for tag, meta in REGISTRY.items():
                run_component(browser, tag, meta)
            if not REAL:
                verify_instance_isolation(browser)
                verify_expansion_navigation(browser)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
