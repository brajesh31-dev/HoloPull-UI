# HoloPull UI

Interactive browser controls by [Brajesh Kumar](https://github.com/brajesh31-dev).

[Gallery](https://brajesh31-dev.github.io/HoloPull-UI/) · [Component guide](docs/API.md) · [Integration guide](docs/INTEGRATION.md) · [Verification](docs/ROADMAP.md)

## Try a control

Run `npm start` in the checkout with Python on your path. Open [the local gallery](http://127.0.0.1:8080/) and use the search box or the category filter. The gallery loads scenes as you scroll. Open **Stage** to isolate a control or **Copy HTML** to reuse its tag.

Save this example next to `holopull.js` and open it through the local server.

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

## Choose a component

| Use | Examples |
| --- | --- |
| Rating and feedback | [Star Pull](star-pull/index.html), [Loader](loader/index.html), [Prism Meter](prism-meter/index.html) |
| Switches and selection | [Toggle](toggle/index.html), [Vault Lock](vault-lock/index.html), [Signal Lever](signal-lever/index.html), [Capsule Carousel](capsule-carousel/index.html) |
| Numeric input | [Orbit Dial](orbit-dial/index.html), [Piston Slider](piston-slider/index.html), [Turbine Dial](turbine-dial/index.html), [Gear Stepper](gear-stepper/index.html) |
| Direct manipulation | [Dropzone](dropzone/index.html), [Claw](claw/index.html), [Plunger](plunger/index.html) |

The six 3D scenes need WebGL 2 with floating-point rendering and load Three.js 0.187.0 through jsDelivr. Eight CSS controls work without WebGL. Some pages request optional Google Fonts.

## Build and test

Use Node.js 22 or newer and Python 3.12. Run `npm run check:foundation` for repository checks, API parity and unit tests. Run `npm run build` for a static preview or `npm run dist` for local archives, checksums and an installer manifest. The package is private. Public registry installation is unverified.

## Project guides

- [API lifecycle](docs/COMPONENT-API.md), [TypeScript declarations](holopull.d.ts), [Custom Elements Manifest](custom-elements.json)
- [Architecture](docs/ARCHITECTURE.md), [engine](docs/ENGINE.md), [accessibility](docs/ACCESSIBILITY.md)
- [Testing, support, security and release process](docs/MAINTENANCE.md)
- [MIT license](LICENSE)
