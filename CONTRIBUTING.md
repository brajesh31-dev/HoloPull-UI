# Contributing

Keep changes focused and preserve public tags, events, asset paths and reduced-motion behavior. Add regression tests and run these commands from the repository root with Node 22+ and Python 3.12:

```sh
npm run check:foundation
npm run build
npm run dist
npm ci --prefix tools/consumers --ignore-scripts
npm run check:consumers
```

Install the pinned Playwright browsers before running consumer checks. Follow [maintenance](docs/MAINTENANCE.md) for the complete browser and security matrix. Regenerate API metadata with `node tools/api.mjs` when changing public contracts. Never commit credentials, generated output, or files without distribution rights. Keep applicable license notices intact.
