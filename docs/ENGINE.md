# Engine architecture and lifecycle

HoloPull's browser wrapper delegates six WebGL2 scenes to isolated iframe documents; eight CSS controls do not require WebGL. Five 3D scenes use the shared Three.js ink pipeline, effects stage and texture cache. Star Pull has its own rendering implementation and two canvases. The lifecycle bridge is deliberately separate from the artwork and shader implementations.

## Frame scheduling and GPU recovery

The shared frame scheduler coalesces requests and supports idempotent pause, resume and disposal. A generation token rejects canceled callbacks even when an old callback is delivered after a new request. The WebGL lifecycle bridge subscribes to initialized canvases, prevents default context-loss handling to allow restoration, pauses rendering, invalidates render targets on restoration, and resumes only after every lost canvas has recovered. All six scene entry points register this bridge, including Star Pull's two canvases. Three.js remains responsible for GPU context recreation. Permanent page exit removes the context listeners and disposes the frame scheduler; bfcache pagehide does not discard resources. Existing per-scene animation choreography and artwork are not changed.

## Audio and resource ownership

Concurrent sample prefetch requests now share work per sample rather than losing the second caller's distinct requests. Failed downloads retry; invalid sample path names are rejected. Decode operations reject stale-context buffer assignment. Live audio output retains its mute state and closes owned contexts on permanent exit. Shared resource-cache aliases dispose once; late resources after disposal are retired. Imported model resource collection deduplicates geometry, materials, textures, skeletons and bitmap cleanup. The shared effects stage ignores nonfinite and nonpositive frame deltas.

## Verification and limitations

Run npm run test:engine for the synthetic scheduler, WebGL event, resource, and audio contract tests. The engine lifecycle workflow tests real context loss/restoration and disposal in headless Chromium on an independent synthetic WebGL2 canvas with external requests blocked. It does not render, export, or redistribute existing sticker or audio assets. This test validates the lifecycle bridge, not the complete visual scene recovery, GPU driver matrix, shader quality, accessibility, physical device performance or all resource paths. The remaining scene-specific rendering and animation acceptance belongs to component and browser verification.
