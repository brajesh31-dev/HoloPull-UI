# Distribution channels

| Channel | Delivery |
| --- | --- |
| GitHub source | Clone or download a reviewed commit |
| GitHub Pages | Moving development showcase; approved versioned downloads may be staged separately |
| Local archives | ZIP, npm-format tarball, installer.json and SHA256SUMS |
| GitHub Releases | Stable tag and immutable versioned files after approval |
| GitHub Packages | Scoped mirror `@brajesh31-dev/holopull` after verified publication |
| npmjs.com | Existing unscoped package identity `holopull`, subject to verified ownership and available version |
| npm / pnpm / Yarn / Bun | Local tarball consumption; remote consumption after publishing |
| jsDelivr / UNPKG / esm.sh | Exact npm version only after verified registry publication |
| Source installer | Full browser bundle verified against trusted SHA-256 manifest |

Do not confuse the private checkout manifest with the separately staged public registry manifest. Do not advertise an unverified public package, CDN URL or release asset.

The installer downloads the entire browser bundle because scenes rely on shared code and assets; it is not a shadcn registry. A separate shadcn-compatible registry would require schema and integration tests.

See [installation](INSTALLATION.md), [release process](RELEASE-PROCESS.md) and [release status](RELEASE-BLOCKERS.md).
