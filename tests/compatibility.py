"""Phase H. Run with --real and HP_THREE_DIR pointing to the pinned Three.js."""
import sys
from playwright.sync_api import sync_playwright
from component_browser import BASE, CSS, REAL, REGISTRY, route_requests, server

PROFILES = [
    (320, 568, 3, True),
    (844, 390, 2, True),
    (768, 1024, 2, True),
    (1440, 900, 1, False),
]
NO_GL = """const original = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
  return kind.includes('webgl') ? null : original.call(this, kind, ...args);
};"""
PROBE = """() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  return !!(gl && gl.getExtension('EXT_color_buffer_float') &&
    gl.getParameter(gl.MAX_DRAW_BUFFERS) >= 3 && gl.getParameter(gl.MAX_COLOR_ATTACHMENTS) >= 3);
}"""


def check_width(page):
    dimensions = page.evaluate("""() => [innerWidth, document.documentElement.scrollWidth,
      ...Array.from(document.querySelectorAll('button:not([role=tab]),button[aria-selected=true],select,input,.card,iframe,main'),
        el=>el.getBoundingClientRect()).filter(r=>r.width && (r.left < -1 || r.right > innerWidth+1))
        .map(r=>[r.left,r.right])]""")
    assert dimensions[1] <= dimensions[0]+1 and len(dimensions)==2, (page.url, dimensions)


def interact(page, touch):
    button = page.locator('button[data-value]').last
    step = page.locator('button[data-step="1"]')
    if step.count():
        step.tap() if touch else step.click()
        assert page.get_by_role('slider').input_value() == '6'
        return
    if not button.count():
        control = page.get_by_role('checkbox')
        before = control.is_checked()
        control.tap() if touch else control.click()
        assert control.is_checked() != before
        return
    if button.get_attribute('aria-pressed') == 'true':
        button = page.locator('button[data-value]').first
    button.tap() if touch else button.click()
    assert button.get_attribute('aria-pressed') == 'true', page.url


def run_profile(browser, name, width, height, scale, touch):
    print(name, width, height, scale, touch, flush=True)
    context = browser.new_context(viewport=dict(width=width,height=height),
        device_scale_factor=scale, has_touch=touch, reduced_motion="reduce",
        is_mobile=touch and name != "firefox")
    context.route("**/*", route_requests)
    page = context.new_page()
    page.add_init_script("window.__hpMeasure = true")
    errors = []
    page.on("pageerror", lambda e: (print("page error:",e,flush=True),errors.append(str(e))))
    page.set_default_timeout(20000)
    try:
        capable = page.evaluate(PROBE)
        print("WebGL2 float targets:", capable, flush=True)
        assert capable or name != "chromium"
        page.goto(BASE+"/index.html")
        page.wait_for_function("n=>document.querySelectorAll('.card').length===n", arg=len(REGISTRY))
        assert page.evaluate("[innerWidth,devicePixelRatio]") == [width,scale]
        check_width(page)
        page.goto(BASE+"/stage.html?c=orbit-dial")
        check_width(page)
        assert page.locator('#stage').bounding_box()['height'] >= 180
        tab = page.locator('#tab-prism-meter')
        tab.tap() if touch else tab.click()
        page.wait_for_function("document.querySelector('#tab-prism-meter').getAttribute('aria-selected')==='true'")
        frame = page.frame_locator('#stage')
        preset = frame.locator('button[data-value="100"]')
        preset.tap() if touch else preset.click()
        assert frame.locator('#level').input_value() == '100'
        if width == 844:
            page.set_viewport_size(dict(width=390,height=844))
            page.wait_for_function("""() => {
              const r = document.querySelector('#tab-prism-meter').getBoundingClientRect();
              return r.left >= 0 && r.right <= innerWidth;
            }""")
            check_width(page)
            assert frame.locator('#level').input_value() == '100'
            page.set_viewport_size(dict(width=width,height=height))
        for meta in REGISTRY.values():
            slug = meta["slug"]
            print(slug, flush=True)
            page.goto(BASE+"/"+slug+"/index.html?hp-muted=1")
            if slug in CSS:
                interact(page, touch)
            elif capable:
                page.wait_for_function("""window.__ready && window.__hpReadMetrics &&
                  __hpReadMetrics().renderers.some(r=>r.frame>0)""", timeout=60000)
                if slug == "toggle":
                    switch = page.get_by_role("switch")
                    page.evaluate("addEventListener('pointerdown',e=>window.inputType=e.pointerType,{once:true})")
                    switch.tap() if touch else switch.click()
                    assert page.evaluate("window.inputType") == ("touch" if touch else "mouse")
                    assert switch.get_attribute("aria-checked") == "true"
                elif slug in ("loader", "plunger", "dropzone", "claw"):
                    sound = page.locator("#soundBtn")
                    sound.tap() if touch else sound.click()
                    assert sound.get_attribute("aria-pressed") == "false"
                sizes = page.evaluate("__hpReadMetrics().renderers.map(r=>[r.width,r.height])")
                assert all(0<w<=4096 and 0<h<=4096 and w*h<=8388608 for w,h in sizes), sizes
            else:
                page.locator('#hp-webgl-unavailable').wait_for()
            check_width(page)
        assert all(not capable and 'HoloPull WebGL unavailable' in e for e in errors), errors
    finally:
        context.close()


def check_unsupported(browser):
    context = browser.new_context(viewport=dict(width=320,height=568))
    context.route("**/*",route_requests)
    context.add_init_script(NO_GL)
    page = context.new_page()
    try:
        for tag, meta in REGISTRY.items():
            if meta["slug"] in CSS:
                continue
            page.goto(BASE+"/tests/fixtures/components.html")
            page.wait_for_function("window.hpLoaded")
            page.evaluate("tag=>{window.el=document.createElement(tag); document.querySelector('#mount').append(el)}",tag)
            page.wait_for_function("el.state==='error' && el.getSnapshot().reason==='webgl-unavailable'")
            retry = page.get_by_role("button",name="Retry demo")
            session = page.evaluate("el.getSnapshot().session")
            retry.click()
            page.wait_for_function("s=>el.getSnapshot().session!==s && el.getSnapshot().reason==='webgl-unavailable'",arg=session)
            assert retry.is_visible()
            page.goto(BASE+"/"+meta["slug"]+"/index.html")
            page.get_by_role("alert").filter(has_text="This 3D demo needs WebGL 2").wait_for()
            assert not page.locator('button:visible,input:visible,canvas:visible').count()
            check_width(page)
    finally:
        context.close()


if __name__ == "__main__":
    assert REAL, "Supply --real"
    name = sys.argv[1]
    try:
        with sync_playwright() as p:
            args = ["--use-angle=swiftshader","--enable-unsafe-swiftshader"] if name=="chromium" else []
            browser = getattr(p,name).launch(args=args)
            print(name,browser.version,flush=True)
            for profile in PROFILES:
                run_profile(browser,name,*profile)
            check_unsupported(browser)
            browser.close()
            print("Phase H passed",name)
    finally:
        server.shutdown()
        server.server_close()
