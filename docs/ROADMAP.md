# HoloPull-UI engineering and release roadmap

Target: HoloPull-UI only. Initial baseline: 14 browser components (six WebGL scenes and eight CSS controls), shared engine, sticker and audio catalog, browser custom-element wrapper and static showcase. The CelRift-UI release process is a reference for engineering gates, not a source of runtime code or assets.

## Sequential acceptance policy

Complete the current phase and resolve all applicable failures before beginning the next phase. Record exact commit, commands, CI outcomes and limitations. Pending checks are not passes. A verified milestone is not a guarantee of exhaustive correctness. Preserve the package private guard and applicable notices. Pages showcase publication is separately authorized below and must use the explicit deployment workflow condition; an ordinary push to main is not permission to publish.

| Phase | Work and exit gate |
| --- | --- |
| A — Repository foundation | Inventory every tracked file, modes, paths, duplicates, assets, tests, tools, manifests and references. Remove only verified dead material; preserve intentional relative asset paths. Pass source audit, unit tests and staging build plus applicable CI. |
| B — Source and architecture | Review every component, engine shader and resource lifecycle, wrapper, audio, input, media, showcase, assets, tools and configurations. Record reproducible findings and severity. |
| C — Defects and quality | Resolve confirmed defects; add regressions, lint and safe error handling. Verify failures are corrected without relaxing gates. |
| D — Shared WebGL engine | Test shader output, context loss/restoration, render scheduling, disposal, resource cache, device-pixel limits and fallback. |
| E — Component functionality | Exercise all 14 current components, properties, events, methods, multiple instances, invalid values and reset/reconnect behavior. Expand catalog only where genuinely beneficial and contract-tested. |
| F — Motion and artwork | Preserve existing animation identity and choreography, review sticker tier parity, audio timing, interruption, idle state and reduced-motion behavior. Verify real rendered scenes using captured evidence. |
| G — Accessibility | Verify keyboard, focus, names, state announcements, contrast, reduced motion and audio controls; document assistive-technology limits. |
| H — Responsive and browsers | Chromium, Firefox and WebKit, touch/pointer, mobile viewports, high DPI, WebGL compatibility and unsupported-device fallbacks. |
| I — Performance | Measure GPU/CPU, loading, asset budgets, idle frames, sound limits and repeated mount/unmount. Verify no unexplained resource growth. |
| J — Security and dependencies | Dependabot configuration, alert settings, CodeQL, resolved npm and Python dependency audits, pinned actions, least privilege and safe DOM/media boundaries. Resolve actionable high/critical findings or record blockers. |
| K — Types and public API | Introduce and validate TypeScript declarations, Custom Elements Manifest, component registry and public event contracts, with exact source parity. |
| L — Builds and packages | Validate package allowlist, standalone and shared modules, asset paths, licenses, deterministic ZIP/tarball builds and SHA-256 checksums. Test clean installations and Three.js delivery. |
| M — Frameworks | Test vanilla, React, Vue, Svelte, Angular and Lit consumer integrations, SSR guards and npm, pnpm, Yarn, Bun installation. |
| N — Showcase | Improve gallery, route navigation, search/filter, examples, mobile layouts and component demos. Test locally; public Pages deployment stays gated. |
| O — Documentation | Premium README, component guides, architecture, engine/API, installation, integrations, accessibility, troubleshooting, testing, security, support, contribution and changelog. Validate examples and links. |
| P — Registry | Design and verify hosted component installer payloads (including shadcn-compatible delivery if appropriate); include all necessary assets, dependencies and notices. Do not claim unsupported installation modes. |
| Q — Automation | Pin Actions, add missing CI gates, artifacts, exact-commit summaries and guarded publishing workflows. Verify normal pushes cannot publish. |
| R — Comprehensive regression | All relevant static, browser, GPU, motion, accessibility, performance, security, framework, registry and packaging tests pass on a frozen commit. |
| S — Candidate | Semver, version parity, release notes, reproducible artifacts, license/notice and distribution-rights review, authorized publishing identity, rollback plan. Keep unresolved release requirements explicit. |
| T — Sequential distribution | After release gates and authorization, verify each channel independently: GitHub Release with checksummed assets; scoped GitHub Packages; npm with trusted publishing; jsDelivr; UNPKG; esm.sh; supported hosted registry; stable GitHub Pages. No channel is claimed available until real exact-version consumption succeeds. |
| U — Final release verification | Clean public installs, version and checksum parity, live routes, CDN module loads, notices and documentation. Record unavailable channels and actual blockers. |
| V — Maintenance | Daily dependency monitoring, issue triage, tested updates, regression policy, semver and follow-up release automation. |

## Phase A — foundation acceptance

Status: accepted on engineering commit [ab66a5d](https://github.com/brajesh31-dev/HoloPull-UI/commit/ab66a5dba3951c050549c42c2e819bf05989b44790b5b39028c509454b79eebc). All four push workflows succeeded. The initial 205-file baseline had checkout failures; the pinned checkout action upgrade in PR #2 restored exact-commit verification.

| Gate | Verified result |
| --- | --- |
| [Source regression](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49172669271) | 207 tracked files; 23 JavaScript and 10 inline syntax checks; 102 local references; 14 component and 50 sticker entries; 26/26 unit tests; 180 staged files. |
| Dependency audits in source workflow | npm audit reported zero vulnerabilities for its audited graph; artwork smoke test and pip audit passed. |
| [Component verification](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49172669254) | Protocol and real browser jobs passed. |
| [Engine lifecycle](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49172669309) | WebGL context verification passed. |
| [Pages build](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49172669326) | Static build passed; public deployment intentionally skipped. |

Retain the eight documented duplicate groups: icon/favicon, five scene-local pop sample groups and two rattle groups. Their existing relative paths are deliberate compatibility boundaries; no safe deletion candidate was established. See [architecture](ARCHITECTURE.md). No runtime code or assets were removed. This acceptance is scoped to Phase A and the audited commit, not exhaustive semantic correctness, future dependency upgrades or publication rights. The acceptance entry is a documentation-only follow-up; its own CI is separate. Phase B is now underway; see the audit below.

## Phase B — source and architecture audit

Status: accepted (see final Phase B audit acceptance below). Initial reviewed snapshot [8d2d822](https://github.com/brajesh31-dev/HoloPull-UI/commit/8d2d8226ea33f5e64fa38db4f4e1d944948c7c14237dbba6af349f45ab434f02), with all four CI workflows passing: [source](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086124), [component](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086168), [engine](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086310), and [staging](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086189). These establish the current baseline, not coverage of the new findings.

### Inventory and architecture review

- Complete tree: 207 tracked blobs, including 50 WebP stickers, 78 WAV samples and two PNGs. Catalog has 50 unique entries, ten per rarity tier. No asset removal or replacement is proposed.
- All 14 component entry points were retrieved and scanned for module imports, timer sites, cleanup, reduced-motion indicators, interactive elements and DOM writes. Six WebGL scenes use the lifecycle bridge; eight CSS controls use native inputs/buttons and shared CSS, including six mechanical controls with a common model.
- Wrapper, registry, shared scheduling, WebGL lifecycle, resource cache, media validation, audio modules, gallery, stage/playground, staging builder, dependency manifests and test suites reviewed at relevant source sections. The 1,608-line shared engine and large scene files require further detailed shader and state-machine review; the static inventory does not certify all behavior.
- Binary assets were inventoried by Git metadata and catalog parity, not independently decoded or visually reviewed in this pass. Current tests are Chromium-based, not a three-engine compatibility matrix.

### Prioritized findings and reproducible follow-up

| ID / priority | Finding and evidence | Required regression or acceptance |
| --- | --- | --- |
| B01 / high, packaging compatibility | holopull.js:63 extends HTMLElement at module evaluation, before the customElements guard near line 496. Node/SSR consumers without DOM globals cannot import the entry directly. | Run node --input-type=module -e "import('./holopull.js')" in the checkout; design an explicit browser-only entry or SSR-safe metadata/registration boundary and verify client hydration. |
| B02 / high, integration/privacy boundary | engine/interaction.js postSceneEvent and announceSceneReady use wildcard target origins; dropzone/index.html:1252-1254 sends local filename, size and classification to the embedding parent. Parent command validation checks the direct parent window, not a configured origin. Cross-origin embedding is deliberate, but its trust and metadata policy is not fully documented. This is not proof of unauthorized transmission. | Specify supported embedding origins, explicit trust policy and minimal payload contract. Test same-origin and cross-origin frames, parent navigation, unrelated messages, session rejection and local-file metadata handling without sending file contents. |
| B03 / high, dependency integration | The bare three import in the engine and scene import maps use Three.js 0.170.0; the root package declares no dependency and the audit manifest separately pins it. A manifest-only upgrade would break tools/audit-repository.mjs:79-80 version parity. | Verify clean installed consumer resolution, update all relevant import maps and audit manifest together if upgrading, then run real shader/scene tests. Do not merge the isolated Three.js update blindly. |
| B04 / medium, motion | Star Pull, Dropzone, Claw, Loader and Plunger capture prefers-reduced-motion.matches once; Toggle retains a MediaQueryList. CSS controls already have reduced-motion rules. | Change preference while a real scene is mounted in both directions; verify state, animation and audio remain appropriate, and cleanup any new listeners. |
| B05 / medium, interruption | Toggle schedules a 340 ms styling callback near line 247 without storing its handle. Star Pull has several delayed UI callbacks; Loader and Plunger already own arrays for some timers. | Rapid toggle/reset/reconnect and interrupted interaction tests; assert obsolete delayed work cannot alter a newer state. Review each timer before changing choreography. |
| B06 / medium, gallery resources | site/gallery.js:33-36 mounts each visible stage once and stops observing it; filter at line 88 hides cards but retains mounted frames. Existing scene visibility pacing helps GPU work, not necessarily retained resources. | Measure frame/context and memory behavior after scrolling, filtering, clearing and repeating; establish an evidence-based resource budget and eviction policy if necessary. |
| B07 / medium, media coverage | Dropzone checks dimensions after image load/video metadata and validates local GLB before parsing; cleanup revokes object URLs, disposes textures and rejects stale item callbacks. Existing tests do not establish resource ceilings for every malformed or oversized decoded payload. | Exercise synthetic oversized images, malformed GLB accessors, reset during decode, repeated previews and resource counters. Document limits accurately; do not describe checks as antivirus or sandbox. |
| B08 / medium, verification coverage | tests/component_browser.py and tests/webgl_lifecycle.py launch Chromium only; real scene tests primarily establish readiness and selected interactions. | Expand normal/reduced-motion, Firefox/WebKit, keyboard, touch, real context recovery and repeated-mount matrix. Record unsupported environments rather than hiding failures. |
| B09 / medium, format/asset audit | tools/audit-repository.mjs:24 ignores references not starting with a dot; it validates JSON and JS/inline scripts but does not decode all binary assets or fully parse HTML/CSS. | Add tracked-format classification, path normalization, CSS/HTML/Markdown local-link checks, asset decoding and negative fixtures. |
| B10 / medium, API and distribution | package.json exposes four subpaths and contains no types field; the tree contains no TypeScript declarations or Custom Elements Manifest. Registry is an internal metadata map, not a proven shadcn installer registry. | Define typed events/properties/methods, manifest parity, strict consumer fixtures and verified package/installer formats before advertising them. |
| B11 / medium, build reproducibility | build.mjs stages the allowlisted preview safely and tests reject unowned directories and symlinks. No two-build archive/checksum gate exists; .gitignore globally excludes package-lock.json. | Add deterministic artifact generation, exact source/package parity and resolved tool dependency locking where appropriate. |
| B12 / low, documentation consistency | docs/ARCHITECTURE.md:7 and docs/ENGINE.md:3 still describe two CSS controls; current registry has eight. | Correct catalog counts and add automated documentation consistency checks. |
| B13 / review, semantic ambiguity | dropzone/index.html:945-951 computes tierForFile and line 1201 passes it, but line 1061 initializes item.tier from rollTier(). It is unclear whether randomized rarity intentionally supersedes file classification. | Establish expected product behavior before changing; test the selected semantics. |

High denotes engineering priority, not a confirmed CVSS vulnerability. Findings distinguish observed source behavior from risks requiring reproduction. No runtime fixes have been made in Phase B. Further detailed scene/shader review, remaining file-level semantic review and actual reproductions are needed before closing Phase B. Once the audit is accepted, Phase C handles confirmed defects; later phases own deeper engine, security, motion, compatibility and packaging work. Do not advance solely because the current baseline is green.

### Detailed review and audit follow-up

Additional source review traced InkPipeline's MRT, edge detection, blur, resolve, scissor and disposal paths; the sticker material/cache ownership; FxStage lifecycle; Toggle generation guards and delayed work; and Dropzone's preview, reveal and reset boundaries.

- B14 / medium — renderer state isolation: InkPipeline.render changes clear color and scissor state and restores the render target and autoClear, but not the incoming clear color/alpha or scissor rectangle/test setting. Reproduce with a renderer state fixture, including exceptions; preserve caller state without changing the render choreography.
- B15 / medium — audit observability: add strict UTF-8, tracked file-mode and portable path classification to the existing repository audit. Add actual Node import diagnostics in a separate process. Add read-only image decoding, SVG XML and WAV container checks to the existing artwork CI job.
- B12 documentation count corrected in both architecture and engine guides. The 14 registered controls comprise six WebGL scenes and eight CSS controls.

These checks require fresh exact-commit CI. This pass does not establish complete shader correctness, every interaction path or visual/audio quality; keep Phase B open until remaining audit evidence is verified. No runtime animation or asset changes were made.

### Verification update and scene state-machine review

All four workflows passed on [d7288f8](https://github.com/brajesh31-dev/HoloPull-UI/commit/d7288f8e3d96499ef4ca82180ffeaf48573fe6cbf5ec52d38f63682ae334c78b): [source](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173740818), [engine](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173740740), [components](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173740719) (failed installation job retried successfully after an upstream APT HTTP 403), and [staging](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173740679). The new audit decoded 50 WebP and 2 PNG images, parsed 5 SVGs and validated the container structure of 78 WAVs. Node import diagnostic reproduced B01: ReferenceError: HTMLElement is not defined. All 26 unit tests passed.

Reviewed the principal command, state-transition, reveal, reset and disposal paths of all six WebGL scenes: Star Pull busy/tween/reveal, Toggle generation/close delay, Dropzone empty/falling/smoke/shaking/revealed and reset, Claw aiming/dropping/grabbing/lifting/revealed and shuffle, Loader loading/anticipation/pop and restart, Plunger ready/pulling/launch/stall/anticipation and reload. Loader and Plunger explicitly clear owned timer arrays on restart/exit. No runtime changes made.

- B16 / high, recoverability — Star Pull sets busy=true and locks the controls in pull() (lines 3053-3067), starts a potentially rejecting sticker load, awaits it near line 3127, and only clears busy after successful reveal. ensureToyLoaded (line 2974) delegates to the rejectable resource cache; probeAvailableToys (line 2998) adds catalog IDs without checking asset availability. A missing or failed sticker request can therefore leave the interaction locked. Reproduce by aborting one selected sticker request in a browser test with synthetic data, assert an error state and successful retry, and prevent unhandled rejection. This is a source-confirmed failure path, not an executed browser reproduction yet.
- Remaining audit work: complete granular shader/scene semantic review and reproduce prioritized failure paths not yet exercised, including B14 renderer state isolation and B16. Existing green CI does not cover those failure paths. Phase B was open at this intermediate checkpoint; see final acceptance below.

### Final Phase B audit acceptance

Accepted on the audited engineering snapshot [23e7f01](https://github.com/brajesh31-dev/HoloPull-UI/commit/23e7f0198877f58b54d776fd81deccf1103b869baca739e46d7dd4d033dc1554). All four exact-commit workflows passed: [source](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49174864204), [components](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49174864095), [WebGL lifecycle](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49174864111), and [staging](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49174864080). Public deployment remains intentionally skipped. Prior status entries document the audit's progression, not the current status.

The final targeted semantic pass reviewed shader material bindings, MRT attachment layouts, edge/blur/resolve passes, depth conversion, sticker front/back/core shaders, particle limits and ownership, principal scene transitions, dependency and packaging boundaries, build path safety, browser fixtures and API documentation. It included a scan of shader sites in the shared engine and all six WebGL scenes. The earlier whole-tree static audit, entry-point reviews, asset validation and real Chromium checks remain the broader coverage evidence.

| Finding | Final audit evidence |
| --- | --- |
| B01 | Exact-commit CI diagnostic reproduced ReferenceError: HTMLElement is not defined. |
| B02 | Executed the actual isParentCommand and postSceneEvent functions with synthetic parent/window objects and a synthetic filename. Direct parent accepted regardless of supplied origin; unrelated window rejected; filename metadata was posted with target origin *. This establishes the designed trust boundary, not an observed third-party disclosure. |
| B13 | Executed the actual item initializer with spec.tier=5 and deterministic Math.random values 0 and 0.99. It produced tiers 1 and 5 respectively. Preserve randomized behavior until an explicit product contract is selected; do not silently alter choreography. |
| B14 | Executed the exact shared InkPipeline.render method against a synthetic renderer on normal completion and a forced render exception. Caller target and autoClear restored; caller clear color 123, alpha 0.6 and enabled scissor [2,3,4,5] changed to color 0, alpha 0 and disabled scissor [1,2,3,4] in both cases. State leakage reproduced at the method boundary. |
| B16 | Executed the exact Star Pull pull function with a synthetic rejected sticker promise and immediate reduced-motion tween/scene doubles. The call rejected with the synthetic load failure; busy and locked both remained true. Recoverability defect reproduced at the function boundary. |
| B17 / high, shader portability | Literal-bound scan found 11 reversed smoothstep calls: shared engine 5 (1037, 1043, 1044, 1094, 1100), Star Pull 2 (950, 2113), Dropzone 2 (582, 591), Claw 2 (323, 325). Also review expression-bound reversals, including the shared resolve shader's rIn + aa / rIn - aa. GLSL ES specifies undefined results for descending or equal edges ([smoothstep reference](https://docs.gl/el3/smoothstep)). Use one minus an ascending-edge smoothstep for intended inverse ramps and validate equivalent visual output. This is a source-confirmed portability defect, not a measured failure on all GPUs. |

The synthetic executions used the actual extracted functions from the audited commit, not rewritten implementations. They did not execute the surrounding full WebGL scene or real media; full integration regressions remain mandatory in the repair phases.

#### Reproducing the two priority failures

From a checkout of the audited commit, run this isolated diagnostic with Node 22+. It observes the baseline rather than adding a test that requires defects to remain present.

```js
// Run using node --input-type=module, with the following as stdin.
import { readFileSync } from 'node:fs';
const engine = readFileSync('engine/holopull-engine.js', 'utf8');
const html = readFileSync('star-pull/index.html', 'utf8');
function excerpt(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + 1);
  if (a < 0 || b <= a) throw Error('Audit anchors changed');
  return source.slice(a, b);
}
const method = excerpt(engine, '  render(scene, camera){',
  '  /** Release only resources owned by this pipeline.');
const render = new Function('return ({' + method + '}).render')();
for (const fail of [false, true]) {
  const state = {target:'caller-target',color:123,alpha:.6,
    scissor:[2,3,4,5],enabled:true};
  const r = {autoClear:true,getRenderTarget:()=>state.target,
    setRenderTarget:v=>state.target=v,getPixelRatio:()=>1,
    setScissorTest:v=>state.enabled=v,setScissor:(...v)=>state.scissor=v,
    setClearColor:(c,a)=>{state.color=c;state.alpha=a},clear(){},
    render(){if(fail)throw Error('synthetic render fault')}};
  const ctx = {renderer:r,computeScissor:()=>({fx:1,fy:2,fw:3,fh:4,
    cx:1,cy:2,cw:3,ch:4}),_needsFullClear:true,w:64,h:64,
    mrt:{},edgeRT:{texture:{}},blurHRT:{texture:{}},smoothRT:{},
    blurMat:{uniforms:{tSrc:{},uDir:{value:{set(){}}}}},
    resolveMat:{uniforms:{uNear:{},uFar:{},uOpacity:{}}}};
  let error=null;
  try{render.call(ctx,{}, {near:.1,far:100})}catch(e){error=e.message}
  console.log('B14', {fail,error,state,autoClear:r.autoClear});
}
const pull = excerpt(html, 'async function pull(starN, btn, forcedToyId = null){',
  "/* each tier's rarity-colored");
const fixture = 'let busy=false,lastStar,current,currentToy,currentObj;'
  + 'const toy={id:"synthetic",tier:1},availableIds=new Set([toy.id]),'
  + 'toyById={synthetic:toy},rollRandomToy=()=>toy,TIERS=[null,{dimCol:"",dim:0}];'
  + 'const ensureToyLoaded=()=>{const p=Promise.reject(Error("synthetic sticker failure"));p.catch(()=>{});return p};'
  + 'let locked=false;const starsEl={classList:{add(){locked=true},remove(){locked=false}}},'
  + 'paint=()=>{},pressStar=()=>{},styleCapsule=()=>{},camera={position:{copy(){}}},camBase={},'
  + 'capsule={rotation:{set(){}},position:{set(){}},scale:{setScalar(){}}},RM=true,'
  + 'wait=async()=>{},app={classList:{add(){}}},dim={style:{}},CAPS=1,tween=async()=>{},reveal=async()=>{};';
const observe = 'let error=null;try{await pull(1,null,"synthetic")}catch(e){error=e.message}return {busy,locked,error};';
console.log('B16',await new Function('return (async()=>{'+fixture+pull+observe+'})()')());
```

#### Finding disposition and next phase

| Workstream | Assigned findings | Acceptance |
| --- | --- | --- |
| C — confirmed defect resolution | B05, B14, B16, B17; B13 contract review | Failure recovery and regression fixtures; do not leave confirmed defects silently unresolved. |
| D/F/G/H/I/E — engine, motion, accessibility, browsers, performance, components | B04, B06, B07, B08 and full-scene validation of C fixes | Real rendered output, interaction and resource tests; no claims of universal GPU or physical-device coverage. |
| J — security and dependency management | B02, B03 | Explicit message trust boundary, media safety, synchronized Three.js dependency tests and current advisories. |
| K/L/M/P — API, packaging, frameworks, registry | B01, B03, B10, B11 | SSR-safe import strategy, actual clean consumers, typed API, reproducibility and registry acceptance. |
| Q/R/O — verification automation and documentation | B09, B12, B15 | B12 corrected and B15's source/asset audit implemented and passed; remaining link/parser, negative fixture and coverage expansion tracked. |

Phase B's audit deliverables (inventory, architecture/semantic review, prioritized findings, source-based reproductions and exact-commit verification) are complete. The audit does not mean all findings are fixed or all possible defects discovered. Full rendered visual, security, browser, packaging and publication acceptance belongs to later phases. No source, artwork, license or release guard was changed by this acceptance entry. Phase C is next and has not begun. This documentation-only acceptance commit has separate CI; the engineering evidence above is frozen to the audited snapshot.

## Phase C — defect resolution and code quality

Status: accepted on engineering commit [114ad44](https://github.com/brajesh31-dev/HoloPull-UI/commit/114ad44988e4927a027c5d6451946b75ade4b13ba9683aeae4a36aa4aa8b6556). All four exact-commit workflows passed.

| Gate | Evidence |
| --- | --- |
| [Source regression](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49176184232) | 28/28 unit tests, including stale timer rejection and renderer-state restoration; source checks, staging and 135 asset validations passed. Audited dependency graphs reported no known vulnerabilities. |
| [Component verification](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49176184228) | Both protocol and real Chromium jobs passed; all 14 real components initialized and exercised according to their test contracts. Star Pull's deliberately aborted sticker request recovered, then successfully retried and emitted its success event. |
| [Engine lifecycle](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49176184218) | Synthetic WebGL context lifecycle passed. The shared renderer method also passed targeted normal and exceptional state-restoration fixtures. |
| [Static Pages build](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49176184246) | Build passed; public deployment intentionally skipped. |

Phase C's scoped implementation and regression gates are complete. Full visual comparison, real-scene GPU recovery, broader browser coverage, accessibility and package verification remain separate roadmap gates. This acceptance entry is documentation-only, with its own CI. Phase D has not begun.

- B05: reusable generation-scoped latest-timer owner; Toggle cancels outdated pill and capsule-close callbacks on new input and exit; Star Pull owns hint and collection timers and clears them on exit.
- B14: both shared and Star Pull multipass renderers restore incoming clear color/alpha, global scissor rectangle/test, target face/mip and autoClear in finally, including render exceptions. Renderer-state unit fixture added.
- B16: Star Pull resolves the selected sticker before entering the opening sequence. A rejected asset leaves the machine unlocked, announces a retryable error, and emits no success event. A startup preload failure does not lock the scene. Existing animation choreography is preserved after successful load; a cold pull may wait for its asset before animation starts. Browser fault-injection regression attempts a real failed request followed by retry.
- B17: reversed literal and identified expression-bound smoothstep calls in shared engine, Star Pull, Dropzone and Claw converted to explicit inverse ascending ramps. No palette, timing, geometry or asset replacement.
- B13: preserve existing randomized rarity; removed ignored file-tier computation. File format still controls preview classification, not reward rarity.
- Runtime changes are limited to these identified defects. No publication guards or licenses changed. Unit and real Chromium regression checks must pass; full GPU/browser visual comparison and other findings stay assigned to their previously defined later phases.

## Phase D — shared WebGL engine

Status: accepted on engineering commit [6ed082f](https://github.com/brajesh31-dev/HoloPull-UI/commit/6ed082f19119a47adf2eb550e6b58a90b812f7bc965eb1b79e5f2f1dad123f02). All four exact-commit workflows passed.

| Gate | Evidence |
| --- | --- |
| [Source regression](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49177444237) | 31/31 unit tests, source and asset audit, build and dependency checks passed. |
| [Component verification](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49177444226) | Protocol and real component jobs passed across all 14 components. |
| [Engine lifecycle](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49177444259) | Synthetic WebGL2 loss/restoration; stable shader pixel output before and after resize; two recovery cycles for each of seven contexts in six real scenes; scheduler pause, restoration, draw submission and disposal gates; explicit unsupported-WebGL wrapper and standalone fallback passed. |
| [Pages build](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49177444284) | Static build passed; public deployment intentionally skipped. |

Engine recovery test corrections replaced the final-pass draw counter with actual nonempty WebGL draw submissions, and activated both Star Pull rendering surfaces with existing deterministic scene controls. Both contexts had to submit new draws after restoration; no recovery gate was removed. The shared synthetic shader produced 2,104 occupied pixels in both initial draws and 1,932 after resizing, with an unchanged center RGBA of [255,82,104,255]. All six scenes reported scheduler disposal. The tests use local pinned Three.js and software-rendered Chromium, not a physical-GPU benchmark or a cross-browser visual-fidelity certification. These wider gates remain assigned to subsequent phases. No source assets, release guards, or licenses were changed by this documentation-only acceptance. Phase E is next and has not begun.

- Bound drawing buffers to the existing preferred DPR, 4096-pixel maximum dimension, 8,388,608-pixel area and device texture/renderbuffer/viewport limits. Avoid unchanged drawing-buffer reallocations. Both ink implementations retain their existing supersampling settings and honor hardware dimension limits.
- Consume scheduler callbacks once, expose opt-in pause/context/size diagnostics, remove resize listeners on permanent scene exit, and explicitly invalidate shared dirty-region history on context restoration. Preserve the existing full-clear Star Pull pipeline.
- Fail visibly when WebGL2 floating-point render targets or required MRT attachments are unavailable. The existing authenticated iframe origin/session checks guard a new explicit initialization-error message; standalone scenes show an alert. No new success event or publication path.
- Add pure sizing and scheduler fixtures plus actual Chromium context loss/restoration for the six production scenes (seven contexts), repeated recovery, shader output on synthetic geometry, and forced unsupported-device fallback. Serve pinned Three.js locally and block unrelated requests. Verify existing component and source regressions too.
- Preserve scene timing, art, palette, and motion presets on supported hardware; a very large viewport can render below its nominal DPR to bound resources. No public deployment or package publication. Phase E must not begin before exact-commit tests pass; physical-device, full motion and cross-browser validation are later phases.

## Phase E — component functionality

Status: accepted on engineering commit [a57b715](https://github.com/brajesh31-dev/HoloPull-UI/commit/a57b715e60583b591043d806b382fb3d014b8620c2bfdf5dc289d4e5f300a53e). All four exact-commit workflows passed. Phase D's final acceptance commit e442345 passed all four workflows before this work began.

| Gate | Evidence |
| --- | --- |
| [Source regression](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49178329230) | Source, unit, asset, build and dependency regression checks passed. |
| [Component verification](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49178329237) | Both protocol and real Chromium jobs passed. All 14 real components passed; all 14 wrapper pairs passed independent-state and reconnect checks (six WebGL protocol doubles and eight real CSS controls). The real tests exercised Star Pull asset failure/retry and repeated pull, Toggle duplicate suppression, Dropzone synthetic local-file reveal/reset/repeat, Claw bounded selection/shuffle/reselection, Loader completion/replay, and Plunger weak-shot rollback, duplicate-launch suppression and successful replay. The gallery, six stage deep links, normal-motion piston and narrow viewport checks passed. |
| [Engine lifecycle](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49178329285) | Existing engine lifecycle and real-scene recovery regression workflow passed. |
| [Static Pages build](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49178329277) | Build passed; public deployment intentionally skipped. |

Phase E's scoped component functionality gate is complete. The Claw stale-reveal guard is source-reviewed and exercised by ordinary shuffle/reselection; the suite does not force a delayed texture response at precisely that race boundary. Independent-instance checks for the six WebGL wrappers use protocol doubles, not simultaneous real GPU scenes. Existing catalog size remains 14; no unrelated components were added. Full normal-motion visual comparison, assistive technology, browser matrix and physical GPU testing remain later gates. This acceptance entry is documentation-only and has separate CI. Phase F has not begun.

- Keep all 14 existing components and their original artwork and choreography. Expand functionality where useful rather than inventing unrelated components.
- Add Claw selectSlot(slot), a bounded public selection command using the existing grab sequence, and protect a new selection from a delayed sticker load belonging to an old reveal or shuffle.
- Prevent Plunger's programmatic launch command from interrupting charging, flight, anticipation or breech reload. Gate native charge entry during the brief reload interval too. Preserve weak-shot rollback and the existing launch timing.
- Expand real component tests to verify successful semantic events and replay for Star Pull, Toggle, Dropzone, Claw, Loader and Plunger, including synthetic local-file selection, invalid input normalization, duplicate launch suppression, and reset/reconnect. Test all 14 wrapper classes in isolated pairs using protocol doubles for the six WebGL scenes and real CSS controls.
- No new catalog entries in this pass: the existing 14 controls provide the scoped feature set, and any later expansion must have a distinct use case and match the original art/motion. No public distribution or release changes.
- Scope limitations: multiple-instance protocol tests do not establish simultaneous GPU load across all WebGL scenes; full normal-motion comparison, assistive technology, cross-browser and physical GPU budgets remain later gates. Do not advance to Phase F until required tests pass.

## Phase F — motion and artwork

Status: accepted on engineering commit [250d86a](https://github.com/brajesh31-dev/HoloPull-UI/commit/250d86acc7f6c5d99d0c2c5a66bba65c300fc013ec21c6689f2a25ff019ea08d). All four exact-commit workflows passed.

| Gate | Evidence |
| --- | --- |
| [Source regression](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49179528472) | 31/31 unit tests, five rarity palettes matched, source/build and dependency audits passed; 135 tracked assets validated (50 WebP, 78 WAV, 2 PNG, 5 SVG), synthetic artwork smoke test passed. |
| [Component verification](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49179528429) | All three jobs passed: protocol, real reduced-motion and real normal-motion. All 14 components passed in both real modes. The motion job recorded six successful live preference/idle pose checks and 28 initial/completed PNG frame hashes at 420x660. Existing component completion, replay and lifecycle assertions remained enabled. |
| [Engine lifecycle](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49179528516) | Engine lifecycle regression and scene recovery passed. |
| [Static Pages build](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49179528499) | Build passed; public deployment intentionally skipped. |

The Phase E-to-F comparison contains 11 changed source/test/documentation files, no changed media. Audio-trigger call-site comparison for Toggle, Dropzone, Claw, Loader and Plunger found 77 matching call sites; Star Pull's audio-related source lines were unchanged. This is source-level timing preservation evidence, not a measured audible synchronization test. The 28 captured frames are automated evidence of rendered capture and successful interactions; their hashes alone do not prove pixel-level visual fidelity. No manual visual or auditory certification was performed. The scoped automated Phase F gate is complete; wider cross-browser, physical-device and accessibility checks remain in subsequent phases. Some essential animations and holographic shader motion persist in reduced-motion mode. No publication or artwork replacement occurred. This documentation-only acceptance has its own CI. Phase G has not begun.

- Preserve existing normal-motion choreography, shader palette, artwork files and audio samples. Compare all five duplicated Star Pull/shared rarity palettes in the source audit.
- Apply live reduced-motion preferences to Star Pull, Dropzone and Claw instead of capturing startup values. Suppress selected decorative camera/idle/prize motion in these scenes and Loader/Plunger. Keep necessary mechanical action and completion events.
- Own Loader and Plunger status-pill timers, cancel on scene exit, and avoid stale callbacks.
- Add a normal-motion real Chromium matrix job for all 14 components, retaining both existing test jobs. Sample actual root pose across a live media preference change in six WebGL scenes, and capture initial/completed rendered PNG evidence for every component. Frame hashes and dimensions are logged; no artwork or screenshots are uploaded.
- Existing asset decode, catalog parity, audio container validation, engine recovery and replay tests remain required. Automated capture evidence does not establish human-reviewed pixel fidelity, audio perception or physical-device coverage. No release or distribution changes.

## Phase G — accessibility

Status: implementation in progress; exact-commit verification required.

- Expose Star Pull loading and busy state to assistive technology; ignore activation of locked rating controls. Preserve result and return focus behavior.
- Use stable accessible names for scene sound and action buttons. Distinguish each scene's local sound preference from the host mute override without changing the audio engine. Expose Claw selected slot via pressed state, and separate Plunger progress announcements from its interactive charge button.
- Name gallery actions by component; restore focus when filtering hides a focused card; expose specific fallback reasons and preserve focus when a focused iframe fails.
- Extend actual browser tests for control names, keyboard sound toggles, focus outlines, master mute description and selected-state announcements. Keep existing keyboard, reduced-motion, replay and error handling coverage.
- Scope: automated targeted accessibility checks do not certify WCAG conformance, color contrast of every rendered shader state, screen-reader behavior or physical assistive technology. Full contrast review and broader verification remain explicit work.
- Pages builds remain enabled. See the subsequent Pages-only authorization and notice-preservation entry; this does not accept Phase G or authorize package release.

## Dependency policy

Track GitHub Actions, the root npm manifest, tools/dependencies/package.json (Three.js), and the tools Python requirements. Dependabot configuration enables bounded daily update PRs, not automatic merges. Verify repository-level alert and security-update settings separately. Three.js is a browser runtime dependency even though the root manifest has no npm dependencies. Its import maps, audit manifest and version-drift checks must be synchronized for an upgrade. Test real rendering, not just syntax. Audit actual resolved dependency trees and browser/artwork tooling in isolated environments. Preserve exact pins and never expose secrets or weaken CI.

## Distribution constraints

The current package version is 1.2.0 and private; Pages deployment is separately enabled only on explicit authorization. Neither a version in package.json nor a local build constitutes a public release. Review distribution rights and preserve all applicable third-party terms before any publication. Do not remove release safeguards to make a test pass. npm first publication and trusted publisher registration may require an authorized account action; do not advertise CDN or registry paths before verification.

## Pages-only publication authorization

The maintainer confirmed distribution rights and expressly requested GitHub Pages deployment on December 14, 2026. A pinned comparison found substantial shared engine source with Capsule Club, whose scoped MIT LICENSE expressly permits redistribution of its code and assets subject to retention of the notice. Include its full notice in THIRD-PARTY-NOTICES.txt and stage it alongside the existing HoloPull LICENSE. Do not claim independent authorship is established. Enable deployment only for an explicit authorized commit or manual dispatch, and require the foundation checks and staged-notice comparison before uploading. Existing media is unchanged. This is Pages-only permission; npm, GitHub Packages, and release publication remain outside this authorization. Phase G acceptance remains dependent on its own CI.
