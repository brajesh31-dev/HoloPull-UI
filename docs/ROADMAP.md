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

## Phase A — initial inventory and current blocker

Status: open. Baseline commit 04a8d9941148a92c1ff324e8d88e01bf2c0653786a1a288ef2a0633d1b77bee4 has 205 tracked blobs (5,114,389 bytes); the Git tree response is complete. Eight duplicate groups are the documented icon/favicon pair, five scene-local pop sample groups, and two rattle sample groups. Retain these until a tested migration proves their relative references remain valid. See [architecture](ARCHITECTURE.md).

All four push workflows on that baseline failed during checkout because the runner could not fetch the exact commit. No source, browser or dependency tests were reached in those runs. The next commit must receive fresh exact-commit CI results; do not substitute a moving branch checkout or bypass a failing check. Phase A remains open until the relevant inventory, source, build and CI evidence is verified. No later phase has begun.

## Dependency policy

Track GitHub Actions, the root npm manifest, tools/dependencies/package.json (Three.js), and the tools Python requirements. Dependabot configuration enables bounded daily update PRs, not automatic merges. Verify repository-level alert and security-update settings separately. Three.js is a browser runtime dependency even though the root manifest has no npm dependencies. Its import maps, audit manifest and version-drift checks must be synchronized for an upgrade. Test real rendering, not just syntax. Audit actual resolved dependency trees and browser/artwork tooling in isolated environments. Preserve exact pins and never expose secrets or weaken CI.

## Distribution constraints

The current package version is 1.2.0 and private; the Pages deploy job is disabled. Neither a version in package.json nor a local build constitutes a public release. Review distribution rights and preserve all applicable third-party terms before any publication. Do not remove release safeguards to make a test pass. npm first publication and trusted publisher registration may require an authorized account action; do not advertise CDN or registry paths before verification.
