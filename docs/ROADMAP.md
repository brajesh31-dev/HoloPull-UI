# HoloPull-UI engineering and release roadmap

Target: HoloPull-UI only. Initial baseline: 14 browser components (six WebGL scenes and eight CSS controls), shared engine, sticker and audio catalog, browser custom-element wrapper and static showcase. The CelRift-UI release process is a reference for engineering gates, not a source of runtime code or assets.

## Sequential acceptance policy

Complete the current phase and resolve all applicable failures before beginning the next phase. Record exact commit, commands, CI outcomes and limitations. Pending checks are not passes. A verified milestone is not a guarantee of exhaustive correctness. Preserve the package private guard, existing notices and disabled public deployment until distribution rights and release authorization are established. Do not use a push to main as permission to publish.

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

Status: in progress. Reviewed snapshot [8d2d822](https://github.com/brajesh31-dev/HoloPull-UI/commit/8d2d8226ea33f5e64fa38db4f4e1d944948c7c14237dbba6af349f45ab434f02), with all four CI workflows passing: [source](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086124), [component](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086168), [engine](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086310), and [staging](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49173086189). These establish the current baseline, not coverage of the new findings.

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
- Remaining audit work: complete granular shader/scene semantic review and reproduce prioritized failure paths not yet exercised, including B14 renderer state isolation and B16. Existing green CI does not cover those failure paths. Phase B remains open; Phase C has not started.

## Dependency policy

Track GitHub Actions, the root npm manifest, tools/dependencies/package.json (Three.js), and the tools Python requirements. Dependabot configuration enables bounded daily update PRs, not automatic merges. Verify repository-level alert and security-update settings separately. Three.js is a browser runtime dependency even though the root manifest has no npm dependencies. Its import maps, audit manifest and version-drift checks must be synchronized for an upgrade. Test real rendering, not just syntax. Audit actual resolved dependency trees and browser/artwork tooling in isolated environments. Preserve exact pins and never expose secrets or weaken CI.

## Distribution constraints

The current package version is 1.2.0 and private; the Pages deploy job is disabled. Neither a version in package.json nor a local build constitutes a public release. Review distribution rights and preserve all applicable third-party terms before any publication. Do not remove release safeguards to make a test pass. npm first publication and trusted publisher registration may require an authorized account action; do not advertise CDN or registry paths before verification.
