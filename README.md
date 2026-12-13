# HoloPull UI

Fourteen interactive browser components maintained by Brajesh Kumar.

## Local preview

```sh
npm start
```

Open http://127.0.0.1:8080/. No npm installation is required. The WebGL scenes need a compatible browser and access to the pinned Three.js runtime.

- [Star Pull](star-pull/index.html), [Toggle](toggle/index.html), [Dropzone](dropzone/index.html), [Claw](claw/index.html)
- [Loader](loader/index.html), [Plunger](plunger/index.html), [Orbit Dial](orbit-dial/index.html), [Prism Meter](prism-meter/index.html)
- [Piston Slider](piston-slider/index.html), [Turbine Dial](turbine-dial/index.html), [Gear Stepper](gear-stepper/index.html)
- [Vault Lock](vault-lock/index.html), [Signal Lever](signal-lever/index.html), [Capsule Carousel](capsule-carousel/index.html)

```html
<script type="module" src="./holopull.js"></script>
<holopull-toggle></holopull-toggle>
```

Run `npm run check:foundation` for the static source audit and regression tests. See [repository foundation and dependencies](docs/ARCHITECTURE.md).

Run `npm run build` to stage the static site locally using `build.mjs`. GitHub Pages showcase deployments require an explicitly authorized deployment commit or manual workflow dispatch. Package publication remains disabled.

## License

[MIT License](LICENSE) · [Applicable distribution notices](THIRD-PARTY-NOTICES.txt)
