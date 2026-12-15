<p align="center">
  <img src="assets/brand/hero.svg" alt="HoloPull UI" width="900">
</p>

# HoloPull UI

**Mechanical, playful and interactive browser controls by [Brajesh Kumar](https://github.com/brajesh31-dev).**

[![Source checks](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/source-check.yml/badge.svg)](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/source-check.yml)
[![Components](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/component-check.yml/badge.svg)](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/component-check.yml)
[![Package verification](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/distribution.yml/badge.svg)](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/distribution.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[Live gallery](https://brajesh31-dev.github.io/HoloPull-UI/) · [Documentation](docs/README.md) · [Releases](https://github.com/brajesh31-dev/HoloPull-UI/releases) · [Release status](docs/RELEASE-BLOCKERS.md)

**Latest stable: [v1.2.0](https://github.com/brajesh31-dev/HoloPull-UI/releases/tag/v1.2.0).** [Open the fourteen-control gallery](https://brajesh31-dev.github.io/HoloPull-UI/) or [download a verified archive](https://brajesh31-dev.github.io/HoloPull-UI/downloads/1.2.0/).

## 🧭 Contents

1. [Overview and how to pick a scene](#overview)
2. [Quick start with Orbit Dial](#quick-start)
3. [Fourteen-component catalog](#component-catalog)
4. [Architecture and asset layout](#architecture)
5. [Distribution and release downloads](#distribution)
6. [Development and verification](#development-and-quality)
7. [Project resources](#project-resources)
8. [License and maintainer](#license-and-maintainer)

| Start with | What you get |
| --- | --- |
| [Gallery](https://brajesh31-dev.github.io/HoloPull-UI/) | Fourteen scenes to compare without installing anything. |
| [Custom-element demo](https://brajesh31-dev.github.io/HoloPull-UI/demo-elements.html) | The same scenes embedded behind the public browser wrapper. |
| [Quick start](#quick-start) | A working example that waits for readiness, then reads a real control event. |
| [Published bundle](https://github.com/brajesh31-dev/HoloPull-UI/releases/tag/v1.2.0) | Released assets and checksums; independent from the current source checkout. |

## Overview

HoloPull UI provides fourteen browser-native custom elements: six WebGL scenes and eight CSS controls. The library combines mechanical interactions, animated feedback, a shared engine, sticker artwork and sound controls with a reusable custom-element API. The CSS controls do not require WebGL. The 3D scenes require WebGL 2 with floating-point rendering and load Three.js 0.187.0 through jsDelivr. Some scenes optionally request Google Fonts.

<img src="assets/brand/component-atlas.svg" alt="Component atlas" width="900">

### Pick the right surface

- **Settings, selectors and dashboards:** start with Orbit Dial, Piston Slider, Gear Stepper or Signal Lever. These CSS controls work without WebGL.
- **A focal interaction:** use Star Pull, Claw or Plunger as a deliberate moment, not as a substitute for a basic form control.
- **File selection:** Dropzone includes a browse alternative. Treat the scene as UI, not a backend upload or a file-validation boundary.
- **State that your app owns:** listen for `holopull-event`, read `detail`, and use the documented wrapper methods once `whenReady()` resolves. [See the event contract](docs/COMPONENT-API.md).

[Try the gallery](https://brajesh31-dev.github.io/HoloPull-UI/) · [Open the custom-element demo](https://brajesh31-dev.github.io/HoloPull-UI/demo-elements.html) · [Try Motion Brake](https://brajesh31-dev.github.io/HoloPull-UI/docs/examples/motion-brake.html) · [Browse integration examples](docs/INTEGRATION.md)


Motion Brake is a standalone documentation example, not one of the fourteen exported elements. It demonstrates keyboard-controlled playback speed, pause, and reduced-motion behavior. [View its source](docs/examples/motion-brake.html).

## Quick start

```sh
git clone https://github.com/brajesh31-dev/HoloPull-UI.git
cd HoloPull-UI
npm start
```

Open http://127.0.0.1:8080/. Search or filter the gallery, open Stage to isolate a component, or use Copy HTML to reuse its tag.

```html
<holopull-orbit-dial id="dial"></holopull-orbit-dial>
<output id="reading"></output>
<script type="module">
  import './holopull.js';
  const dial = document.querySelector('#dial');
  dial.addEventListener('holopull-event', ({detail}) => {
    document.querySelector('#reading').value = String(detail.value);
  });
  await dial.whenReady();
  dial.setValue(75);
</script>
```

Serve the full asset tree over HTTP. See [installation](docs/INSTALLATION.md) and [integration](docs/INTEGRATION.md) for framework and deployment details. For a real settings screen, use the [host form integration guide](docs/HOST-STATE.md) to keep native form submission working even if the scene fails to load.

## Component catalog

| Component | Custom element | Event | Renderer |
| --- | --- | --- | --- |
| [Star Pull](star-pull/index.html) | `holopull-star-pull` | pull | WebGL |
| [Toggle](toggle/index.html) | `holopull-toggle` | change | WebGL |
| [Dropzone](dropzone/index.html) | `holopull-dropzone` | drop | WebGL |
| [Claw](claw/index.html) | `holopull-claw` | select | WebGL |
| [Loader](loader/index.html) | `holopull-loader` | complete | WebGL |
| [Plunger](plunger/index.html) | `holopull-plunger` | launch | WebGL |
| [Orbit Dial](orbit-dial/index.html) | `holopull-orbit-dial` | change | CSS |
| [Prism Meter](prism-meter/index.html) | `holopull-prism-meter` | change | CSS |
| [Piston Slider](piston-slider/index.html) | `holopull-piston-slider` | change | CSS |
| [Turbine Dial](turbine-dial/index.html) | `holopull-turbine-dial` | change | CSS |
| [Gear Stepper](gear-stepper/index.html) | `holopull-gear-stepper` | change | CSS |
| [Vault Lock](vault-lock/index.html) | `holopull-vault-lock` | change | CSS |
| [Signal Lever](signal-lever/index.html) | `holopull-signal-lever` | change | CSS |
| [Capsule Carousel](capsule-carousel/index.html) | `holopull-capsule-carousel` | change | CSS |

See [API lifecycle](docs/COMPONENT-API.md), [generated API](docs/API.md), [TypeScript declarations](holopull.d.ts), [Custom Elements Manifest](custom-elements.json) and [registry](registry.json).

## Architecture

![HoloPull component lifecycle: mount, await readiness, interact, retire](assets/brand/lifecycle-panel.svg)

The wrapper exposes custom elements and typed events; scene pages contain rendering and interaction logic. The shared engine manages WebGL lifecycle and interaction utilities. The gallery and stage are static browser entry points. Package assets must retain their relative layout. The form or application that uses a scene owns persistent state; a successful command submission does not by itself commit a setting. See the [host-state flowchart](docs/HOST-STATE.md#decide-what-counts-as-a-value-change).

| Directory | Purpose |
| --- | --- |
| `engine/` | Rendering, media safety, interaction and lifecycle |
| `stickers/` | Sticker artwork and catalog |
| `site/` | Gallery styling and behavior |
| `tests/` | Source, component, browser and engine checks |
| `tools/` | Audit, API generation, installer, package and consumer tooling |
| `docs/` | API, architecture, integration and release guides |

## Distribution

The source manifest remains private. Install the published release tarball locally, or use the separate GitHub package.

| Channel | What you can use |
| --- | --- |
| GitHub Pages | [Live gallery](https://brajesh31-dev.github.io/HoloPull-UI/) and [versioned downloads](https://brajesh31-dev.github.io/HoloPull-UI/downloads/1.2.0/) |
| GitHub Release | [v1.2.0 ZIP, tarball, installer and checksums](https://github.com/brajesh31-dev/HoloPull-UI/releases/tag/v1.2.0) |
| GitHub Packages | [`@brajesh31-dev/holopull`](https://github.com/users/brajesh31-dev/packages/npm/package/holopull); scoped registry integrity verified by the release workflow |
| GitHub-backed jsDelivr | [Version-pinned root module](https://cdn.jsdelivr.net/gh/brajesh31-dev/HoloPull-UI@v1.2.0/holopull.js); retain the full asset tree when hosting locally |
| Public npm and npm-backed CDNs | Not yet verified; use a GitHub channel above |

See [distribution](docs/DISTRIBUTION.md), [release process](docs/RELEASE-PROCESS.md) and [release status](docs/RELEASE-BLOCKERS.md).

## Development and quality

Use Node.js 22+ and Python 3.12. Run:

```sh
npm run check:foundation
npm run build
npm run dist
```

The project includes browser integration fixtures for vanilla JavaScript, React, Vue, Svelte, Angular and Lit; package-manager checks; accessibility and reduced-motion tests; WebGL lifecycle, performance and media safety tests. See [maintenance](docs/MAINTENANCE.md) for full commands and [roadmap](docs/ROADMAP.md) for verification scope. A passing local test does not guarantee every browser or physical device.

## Project resources

| Need | Guide |
| --- | --- |
| How the interaction should read to a person | [Scene design](docs/SCENE-DESIGN.md) |
| What to rely on in a consuming app | [Compatibility](docs/COMPATIBILITY.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Privacy](docs/PRIVACY.md) |
| How to prove a change | [Testing](docs/TESTING.md) · [Checklist coverage](docs/PROJECT-CHECKLIST.md) |

[Architecture](docs/ARCHITECTURE.md) · [Engine](docs/ENGINE.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Support](SUPPORT.md)

## License and maintainer

[MIT license](LICENSE) · [Distribution notice](NOTICE.md)

Maintained by [Brajesh Kumar](https://github.com/brajesh31-dev). The MIT license covers the project’s own material; separately licensed dependencies and assets retain their applicable terms. Keep the license and distribution notice together when redistributing.
