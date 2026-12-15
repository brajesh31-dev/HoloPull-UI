# Repository foundation and dependencies

## Source inventory and boundaries

The project includes fourteen component routes, the public wrapper, a shared WebGL2 engine, auxiliary audio, interaction and media modules, showcase HTML/CSS, 50 sticker WebPs, 78 WAV files, two PNGs, tooling and CI. The static audit checks the whole tracked tree, JavaScript and inline script syntax, JSON, relative HTML/import references, component registry parity, sticker ID/tier parity, package allowlist and exact-content duplicate groups. The existing local test suites cover numeric normalization, resource ownership, media limits and catalog integrity; the staging regression uses synthetic files.

The six WebGL scenes resolve Three.js through version-pinned import maps. The eight CSS controls do not require WebGL. Runtime assets remain local to the checkout; Google Fonts is an external optional typography resource. No application npm runtime dependency is declared in the root manifest, but this does not make the WebGL scenes dependency-free. The isolated audit manifest tracks the actual Three.js version (0.187.0). The optional artwork utility uses Pillow, NumPy and SciPy; its direct requirements are pinned separately. Do not treat an advisory scan as proof of security. A future Three.js upgrade requires shader, browser and motion regression evidence.

## What happens when a component loads

1. The host imports `holopull.js`, which registers the custom elements and maps each element to a scene route.
2. The wrapper loads the selected page in a titled iframe. Use `whenReady()` before making calls that depend on the scene. The [component API](COMPONENT-API.md) documents methods and the `holopull-event` bridge; do not build integrations on scene-internal DOM.
3. The scene chooses its rendering path. Native CSS controls avoid the WebGL dependency; 3D scenes use the shared [WebGL lifecycle](ENGINE.md). Assets resolve relative to their scene or package paths, so copy the full distribution hierarchy.
4. `registry.json`, the generated API docs, the Custom Elements Manifest and TypeScript declarations describe public contracts. A component addition is incomplete until its registry entry, route, package allowlist, generated metadata and consumer verification agree.

## Scene state and host handoff

```mermaid
sequenceDiagram
    participant Host as Host application
    participant Wrapper as Custom element
    participant Scene as Embedded scene
    Host->>Wrapper: Mount and request readiness
    Wrapper->>Scene: Start isolated frame session
    alt Scene ready
        Scene-->>Wrapper: Current session is ready
        Wrapper-->>Host: whenReady resolves
        Host->>Wrapper: Submit a semantic command
        Wrapper->>Scene: Send to ready session
        Scene-->>Host: Wrapper emits a matching semantic event
    else Unable to load or initialize
        Scene-->>Wrapper: Report failure
        Wrapper-->>Host: Expose status and retry
    end
```

Do not interpret command submission as completion. If you replace the element or reset the frame, wait for the new session. The host owns application state, while the scene owns rendering, audio and choreography. Use [the component API](COMPONENT-API.md) rather than querying across the frame boundary.

## Duplicate and structure decisions

Eight groups share identical content: the icon/favicon pair, five pop sample groups reused across four scene-local audio directories, and two shared rattle sample groups used by loader and plunger. The existing relative audio URLs and favicon paths are deliberate compatibility boundaries. Do not delete or consolidate these files without migration and runtime verification. The gallery redirect is a compatibility route, not dead content. Generated preview output, logs, caches and installed dependencies stay untracked. Development tools and tests remain outside the package allowlist.

## Repeatable checks

Run npm run check:foundation and npm run build with Node 22 or newer. CI also syntax-checks the Python utility and runs an isolated npm advisory audit for the declared Three.js version. The optional artwork-tool requirements are for Python 3.12+; CI verifies installation and dependency consistency, runs a smoke test on a generated geometric fixture, and audits the three exact pinned packages using pip-audit. Install in a virtual environment. No publication, asset uploads or package publishing occurs in this workflow.

## Acceptance boundaries

Static checks do not verify GPU output, WebGL recovery, accessible interaction, audio behavior, browser memory, external network availability or every code path. These are follow-up engineering phases, not implied by a successful build. The source manifest remains private. Main pushes can deploy the Pages preview; only a manual Pages run with the approved SHA stages versioned downloads. Stable GitHub and registry publication have separate gates.

## Engine lifecycle

See [engine architecture and lifecycle](ENGINE.md) for shared scheduling, WebGL recovery, audio ownership and independent test coverage.
