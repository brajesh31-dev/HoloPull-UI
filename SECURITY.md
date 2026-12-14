# Security policy

## Supported versions

The current candidate is 1.2.0. Published versions and their support status will be recorded in [releases](https://github.com/brajesh31-dev/HoloPull-UI/releases).

## Reporting vulnerabilities

Use [private vulnerability reporting](https://github.com/brajesh31-dev/HoloPull-UI/security/advisories/new) if enabled. Do not disclose exploits, tokens, uploaded personal files or sensitive data in public issues. Include the affected version, environment, minimal reproduction and impact. If private reporting is unavailable, contact the maintainer via the repository profile.

## Security boundaries

The wrapper checks message origin, source and session; only trusted scenes should be embedded. File-size and dimension limits are not a malware scanner. Review external dependencies, media parsers, cross-origin policies and browser permissions for your deployment. CI includes dependency audits and CodeQL; a passing scan is not a security guarantee.

See [maintenance](docs/MAINTENANCE.md) for reproducible checks.
