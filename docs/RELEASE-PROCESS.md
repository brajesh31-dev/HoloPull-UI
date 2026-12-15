# Release process

1. Verify rights for every distributed code and asset file, plus applicable third-party notices. Record the exact approved commit.
2. Require successful source, engine, component, distribution and CodeQL workflows on the same main commit. The Pages development preview is separate from stable publication.
3. Set the existing repository variable RELEASE_APPROVED_SHA to the verified main commit. Dispatch the stable GitHub release workflow on main. It regenerates and validates checksummed archives before creating the versioned tag and release.
4. Dispatch the registry publication workflow on main for the existing stable tag, choosing GitHub Packages or npm. The source manifest stays private; only the isolated staged registry package is made publishable. Verify version, local installation, registry identity and remote integrity. npm requires an authorized publishing identity and Trusted Publishing configuration; an unclaimed name is not reserved.
5. Verify public release asset digests, installation and live browser routes. Confirm scoped package visibility separately. Verify the GitHub-backed CDN against the tag. Check an npm-backed CDN only after its exact npm version is live. Ordinary Pages deployments mirror the digest-verified v1.2.0 release files instead of rebuilding that version from preview source.
6. Remove the approval variable. Keep the release assets immutable. Fix issues with a new version; never overwrite a published version. For Pages, redeploy a verified known-good commit.

See [maintenance](MAINTENANCE.md) and [release blockers](RELEASE-BLOCKERS.md).
