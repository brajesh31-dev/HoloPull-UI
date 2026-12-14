# HoloPull UI verification map

The acceptance evidence for a candidate belongs to the exact commit in [GitHub Actions](https://github.com/brajesh31-dev/HoloPull-UI/actions). See [maintenance](MAINTENANCE.md) for commands and release gates.

| Phase | Scope and evidence |
| --- | --- |
| A · Foundation | Inventory tracked sources, package paths, local references and assets with the repository audit. |
| B · Architecture | [Architecture](ARCHITECTURE.md), [engine lifecycle](ENGINE.md) and [interaction boundaries](COMPONENT-API.md). |
| C · Quality | Run the Node regression suite and syntax checks. |
| D · WebGL | Exercise context loss, restoration, shader output, fallback and disposal in all six scenes. |
| E · Components | Check all 14 real scenes and wrapper contracts, including reconnect, state and events. |
| F · Motion | Verify normal and reduced motion, frame captures, sticker palettes and audio assets. |
| G · Accessibility | Verify keyboard, focus, labels and sound state. [Manual coverage limits](ACCESSIBILITY.md) remain. |
| H · Compatibility | Chromium, Firefox and WebKit at 320 × 568, 844 × 390, 768 × 1024 and 1440 × 900. Include touch, mouse, rotation and forced fallback. |
| I · Performance | Profile all controls. Check rendering budgets and repeat the mount cycle seven times on Orbit Dial and Toggle. |
| J · Security | Review CodeQL and Dependabot, dependency audits, local media controls and session validation. |
| K · Public API | Validate declarations, custom element manifest and [generated guide](API.md) against runtime exports. |
| L · Packaging | Build and read back the static ZIP and npm-format tarball twice. Verify asset paths and hashes. |
| M · Consumers | Test server import with four package managers and Orbit Dial in six [browser integrations](INTEGRATION.md). |
| N · Showcase | Exercise the gallery, search, stage navigation, responsive controls and component links. |
| O · Documentation | Verify local links and review examples, support and release instructions. |
| P · Registry | Check local installer metadata and payload digests. Hosted consumption depends on release approval. |
| Q · Automation | Pin action revisions, run CI on changes, require manual approval for stable distribution artifacts; main Pages is a development preview. |
| R · Regression | Require successful source, engine, component, package and Pages build workflows and review code scanning. |
| S · Candidate | Prepare 1.2.0 files. Verify rights, publishing identity and registry availability before release. |
| T · Distribution | Verify Pages, GitHub Releases, GitHub Packages, npm and downstream CDNs separately. Pending for this candidate. |
| U · Public verification | Check public installation, version, routes and integrity after each publication. Pending. |
| V · Maintenance | Daily dependency checks and ongoing triage, retesting and release management. |

## Performance limits

The package budget is 8 MiB of uncompressed files and 2 MiB for a single file. A renderer may use up to 8,388,608 drawing-buffer pixels. The test checks fewer than 512 textures and 2,048 geometries per renderer, and a local readiness timeout of 60 seconds. After warmup, retained growth across five additional mounts must stay under 8 MiB of JavaScript heap and 500 DOM nodes. Detached test frames must disappear after each mount.

The four sample-based scenes limit simultaneous live one-shot samples to 32 per context. Offline exports preserve the full score. Shared grid rendering uses a longer idle interval with reduced motion. Browser timings include emulation and software rendering. Physical device behavior, subjective motion quality and comprehensive accessibility still need separate review.
