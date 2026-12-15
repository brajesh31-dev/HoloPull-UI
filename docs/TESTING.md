# Verification and test evidence

| Gate | What to run | What it proves |
| --- | --- | --- |
| Source and asset contracts | `npm run check:foundation` | Tracked files, registry/API agreement and Node tests for source, geometry-independent logic and runtime contracts. |
| Engine lifecycle | `npm run test:engine` and the [engine workflow](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/engine-check.yml) | Scheduling, resource ownership and tested WebGL context-loss paths. The workflow exercises real scenes as well as focused synthetic cases. |
| Real components | [Component workflow](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/component-check.yml) | Exercised keyboard and state interactions, wrappers, readiness and limited browser coverage. |
| Distribution | `npm run build`, `npm run dist` and the [distribution workflow](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/distribution.yml) | A generated tree and package can be unpacked and used as intended; the workflow is independent of registry visibility. |
| Pages | [Showcase workflow](https://github.com/brajesh31-dev/HoloPull-UI/actions/workflows/pages-showcase.yml) and exact live route | Gallery navigation and hosted files served from the intended build. |

## Record a result someone can reproduce

Give the commit or tag, scene route, browser and viewport, actual rendering mode, motion/audio settings, and whether the scene was standalone or inside the wrapper. Test action, semantic result, and failure behavior independently: a present canvas is not evidence that input changed the host. Compare the same start and finish states with normal and reduced motion when a rendering change matters. Keep publisher verification separate from these checks and do not treat automated screenshots as a manual art approval. See [maintenance](MAINTENANCE.md) for tools and [distribution](DISTRIBUTION.md) for currently published channels.
