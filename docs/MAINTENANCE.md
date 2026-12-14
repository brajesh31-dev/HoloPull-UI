# Maintaining HoloPull UI

## Reproduce the checks

Run commands at the repository root. Install Python requirements inside a fresh virtual environment. The pinned artwork tools need Python 3.12 or newer.

```sh
npm run check:foundation
npm run dist
npm ci --ignore-scripts --prefix tools/consumers
node tools/consumers/node_modules/playwright/cli.js install chromium
npm run check:consumers
npm install --prefix tools/dependencies --ignore-scripts
python -m pip install -r tools/requirements-browser.txt
python -m playwright install chromium firefox webkit
```

Set `HP_THREE_DIR` to the absolute path of `tools/dependencies/node_modules/three`. Run the following checks. Repeat the compatibility command with firefox and webkit.

```sh
python tests/component_browser.py
python tests/component_browser.py --real
python tests/component_browser.py --real --motion
python tests/engine_scenes.py
python tests/compatibility.py chromium --real
python tests/performance.py --real
```

The performance test measures readiness, renderer task duration, GPU process CPU time and GPU command completion latency in software-rendered Chromium. A fence includes queue and scheduling delay. The test samples actual draws separately from Three.js render passes. Each repeated-mount sample collects garbage before measuring. Review trends across comparable runners.

## Contributions and support

For reproducible problems, include the component tag, browser version, viewport, steps, expected behavior and observed behavior in a [repository issue](https://github.com/brajesh31-dev/HoloPull-UI/issues). Avoid attaching personal files or credentials. For a security problem use the repository's private vulnerability reporting channel when enabled. Keep sensitive findings out of public issues.

Keep changes focused and add a regression test. Regenerate metadata with `node tools/api.mjs` when changing the component API. Review keyboard and reduced-motion behavior on visual changes. Keep control state in the wrapper and validate message origin, source and session. Embed only trusted scenes. A parent can receive dropped file metadata. Preview limits and file type checks do not validate arbitrary media as safe.

## Updates

Dependabot checks daily for Actions, npm and Python updates. Keep Three.js import maps, test interceptors, the audit manifest and documentation on the same version. Review findings and release notes, then run all suites. Check the remote CodeQL results separately. New dependencies must have a documented purpose. Do not merge unreviewed updates or disable failing checks.

## Candidate 1.2.0

This candidate includes 14 components, type declarations, SSR-safe metadata import, a browser compatibility matrix, live sample limits, a reduced-motion idle budget and checksummed archives. Keep 1.2.0 for the current private candidate. Before publication, check registry ownership and version availability. Use patch versions for compatible fixes, minor versions for compatible features and a new major version for incompatible contracts.

## Release and rollback

1. Freeze the commit. Verify all Actions results, CodeQL findings and the packaged license and distribution rights. Confirm registry identity and scopes separately.
2. Run the package verifier twice and check SHA-256 parity on the same toolchain. Save the approved commit in the repository variable `RELEASE_APPROVED_SHA` only after approval. Manual dispatch on main can then stage the release artifact and approved versioned Pages downloads. Main pushes deploy a development preview without candidate downloads. Remove the variable after verification.
3. Download the approved files into a clean directory. Verify checksums and install the tarball before any publication. Verify one destination at a time. Check public URLs, version, module loading, assets and all component routes.
4. If a channel fails, stop distribution. Redeploy a known-good verified tree for Pages. For a registry, restore the previous release tag, deprecate the faulty version where supported and publish a corrected version after verification. Never overwrite published archive bytes.

Package publication is disabled by default. No push or dependency PR publishes to a registry. See [release process](RELEASE-PROCESS.md) and [distribution channels](DISTRIBUTION.md).
