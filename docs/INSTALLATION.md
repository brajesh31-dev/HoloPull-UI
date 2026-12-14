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

Download `holopull-1.2.0.tgz` and `SHA256SUMS` from [v1.2.0](https://github.com/brajesh31-dev/HoloPull-UI/releases/tag/v1.2.0), then verify the checksum before installing. All release attachments were checked by the [release workflow](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49189852348). To build instead, run `npm run dist` in a verified checkout.

```sh
npm install /absolute/path/to/holopull-1.2.0.tgz
pnpm add /absolute/path/to/holopull-1.2.0.tgz
yarn add /absolute/path/to/holopull-1.2.0.tgz
bun add /absolute/path/to/holopull-1.2.0.tgz
```

The wrapper resolves scene paths relative to its module; deploy the full package assets, not only a bundled wrapper. See [integration](INTEGRATION.md). The [scoped GitHub package](https://github.com/users/brajesh31-dev/packages/npm/package/holopull) is separate from public npm. See [distribution](DISTRIBUTION.md) for verified channels and versioned downloads.
