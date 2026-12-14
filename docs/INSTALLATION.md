# Installation

## Source checkout

```sh
git clone https://github.com/brajesh31-dev/HoloPull-UI.git
cd HoloPull-UI
npm start
```

Open http://127.0.0.1:8080/. Serve the whole tree over HTTP rather than using file URLs, so relative scene and asset paths resolve.

```html
<holopull-orbit-dial id="dial"></holopull-orbit-dial>
<script type="module">
  import './holopull.js';
  const dial = document.querySelector('#dial');
  await dial.whenReady();
  dial.setValue(75);
</script>
```

## Local tarball

Run `npm run dist` in a verified checkout. Verify SHA256SUMS in dist/1.2.0 before installing the tarball from your own application.

```sh
npm install /absolute/path/to/holopull-1.2.0.tgz
pnpm add /absolute/path/to/holopull-1.2.0.tgz
yarn add /absolute/path/to/holopull-1.2.0.tgz
bun add /absolute/path/to/holopull-1.2.0.tgz
```

The wrapper resolves scene paths relative to its module; deploy the full package assets, not only a bundled wrapper. See [integration](INTEGRATION.md). Registry installation commands are conditional on actual publication; see [distribution](DISTRIBUTION.md).
