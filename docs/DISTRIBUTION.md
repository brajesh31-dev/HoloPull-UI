# Distribution channels

| Channel | What you can use |
| --- | --- |
| GitHub Pages | [Live gallery](https://brajesh31-dev.github.io/HoloPull-UI/) and [versioned downloads](https://brajesh31-dev.github.io/HoloPull-UI/downloads/1.2.0/) |
| GitHub Release | [v1.2.0 ZIP, tarball, installer and checksums](https://github.com/brajesh31-dev/HoloPull-UI/releases/tag/v1.2.0) |
| GitHub Packages | [`@brajesh31-dev/holopull`](https://github.com/users/brajesh31-dev/packages/npm/package/holopull); scoped registry integrity verified by the release workflow |
| GitHub-backed jsDelivr | [Version-pinned root module](https://cdn.jsdelivr.net/gh/brajesh31-dev/HoloPull-UI@v1.2.0/holopull.js); retain the full asset tree when hosting locally |
| Public npm and npm-backed CDNs | Not yet verified; use a GitHub channel above |

Do not confuse the private checkout manifest with the separately staged public registry manifest. Do not advertise an unverified public package, CDN URL or release asset.

The installer downloads the entire browser bundle because scenes rely on shared code and assets; it is not a shadcn registry. A separate shadcn-compatible registry would require schema and integration tests.

See [installation](INSTALLATION.md), [release process](RELEASE-PROCESS.md) and [release status](RELEASE-BLOCKERS.md).
