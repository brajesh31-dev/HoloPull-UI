# Release status and gates

[HoloPull UI v1.2.0](https://github.com/brajesh31-dev/HoloPull-UI/releases/tag/v1.2.0) is the current stable GitHub release. The source manifest deliberately remains private.

The [release workflow](https://github.com/brajesh31-dev/HoloPull-UI/actions/runs/49189852348) verified attached archive checksums and scoped GitHub Packages metadata integrity. The public Pages [versioned downloads](https://brajesh31-dev.github.io/HoloPull-UI/downloads/1.2.0/) are served from the published GitHub release and digest-checked at staging so preview deployments retain the same files. The tagged GitHub-backed jsDelivr root module was byte-verified. Public npm and npm-backed CDNs remain separate and unverified.

## Gates for the next release

Before publishing another stable version, verify the exact commit's CI, the distribution rights of the code, sticker artwork, sound samples and other assets, the approved SHA, registry name ownership and authorized publishing identities. The MIT license and notice must accompany the distributed bundle. No source audit alone establishes asset ownership.

## Redistribution confirmation

On 14 December 2026, Brajesh Kumar confirmed that he has rights to redistribute HoloPull UI’s code, sticker artwork, samples, and bundled assets in downloadable releases and packages. This is a maintainer attestation, not independent provenance verification. Preserve the MIT license, attribution, and all applicable third-party notices. The workflow and publishing-identity gates remain separate.

GitHub Pages is a separate development preview; confirm its deployment and hosted route checks. GitHub Releases, GitHub Packages, npmjs.com and downstream CDNs must each be verified independently. A workflow definition, local archive, or queued run does not prove publication.

The current status can be checked at [Actions](https://github.com/brajesh31-dev/HoloPull-UI/actions) and [Releases](https://github.com/brajesh31-dev/HoloPull-UI/releases).
