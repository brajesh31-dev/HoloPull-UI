# Engine architecture and lifecycle

HoloPull's browser wrapper delegates six WebGL2 scenes to isolated iframe documents; eight CSS controls do not require WebGL. Five 3D scenes use the shared Three.js ink pipeline, effects stage and texture cache. Star Pull has its own rendering implementation and two canvases. The lifecycle bridge is deliberately separate from the artwork and shader implementations.

## Frame scheduling and GPU recovery

The shared frame scheduler coalesces requests and supports idempotent pause, resume and disposal. A generation token rejects canceled callbacks even when an old callback is delivered after a new request. The WebGL lifecycle bridge subscribes to initialized canvases, prevents default context-loss handling to allow restoration, pauses rendering, invalidates render targets on restoration, and resumes only after every lost canvas has recovered. All six scene entry points register this bridge, including Star Pull's two canvases. Three.js remains responsible for GPU context recreation. Permanent page exit removes the context listeners and disposes the frame scheduler; bfcache pagehide does not discard resources. Existing per-scene animation choreography and artwork are not changed.

## Audio and resource ownership

Concurrent sample prefetch requests now share work per sample rather than losing the second caller's distinct requests. Failed downloads retry; invalid sample path names are rejected. Decode operations reject stale-context buffer assignment. Live audio output retains its mute state and closes owned contexts on permanent exit. Shared resource-cache aliases dispose once; late resources after disposal are retired. Imported model resource collection deduplicates geometry, materials, textures, skeletons and bitmap cleanup. The shared effects stage ignores nonfinite and nonpositive frame deltas.

## Verification and limitations

Run npm run test:engine for the synthetic scheduler, WebGL event, resource, and audio contract tests. The engine lifecycle workflow tests real context loss/restoration and disposal in headless Chromium on an independent synthetic WebGL2 canvas with external requests blocked. It does not render, export, or redistribute existing sticker or audio assets. This test validates the lifecycle bridge, not the complete visual scene recovery, GPU driver matrix, shader quality, accessibility, physical device performance or all resource paths. The remaining scene-specific rendering and animation acceptance belongs to component and browser verification.

## Phase D engine safeguards

Each 3D scene checks WebGL2 floating-point color attachment support and the required number of draw buffers before constructing scene assets. Unsupported hardware gets an explicit standalone alert and a session-scoped wrapper error, not a blank loading screen. The module stops initialization; the CSS controls remain independent of WebGL. Context recovery waits for all lost canvases, then invalidates the shared dirty-region history. Star Pull clears all of its offscreen targets on every pass.

Drawing buffers retain existing per-scene DPR preferences under normal conditions, with a 4096-pixel maximum dimension, an 8,388,608-pixel area budget, and tighter hardware texture/renderbuffer/viewport limits. Unchanged size and DPR do not reallocate buffers. Offscreen ink targets remain capped by their existing quality settings and hardware limits. Resize listeners are removed on permanent exit. A delivered scheduler callback is consumed exactly once even if duplicated by a test or host scheduler.

The engine workflow additionally exercises the actual six scenes, including both Star Pull contexts, with local pinned Three.js, reduced-motion fixtures, and software-rendered Chromium. It checks that frame scheduling stops during loss, resumes only after restoration, and ends on disposal. A synthetic geometry fixture checks actual shared shader output; a forced WebGL initialization failure checks wrapper fallback. These are not a physical GPU benchmark, complete animation fidelity comparison, or a browser matrix; those remain later gates.

## Phase F motion consistency

The five rarity palettes are audited against Star Pull's local definitions. Normal-motion scene timing, geometry, color, audio sample selection and artwork are retained. Reduced-motion mode reads the live media preference in each scene; selected root oscillation, camera shake and post-reveal idle rotation are suppressed where they previously continued. Essential state transitions remain animated in some scenes and holographic shader coloration still runs. Loader and Plunger status-pill timers are owned, replaced, and cancelled on exit. The normal-motion Chromium job exercises real component interactions and captures initial/completed PNG frame hashes in memory, with no screenshot uploads. This is automated capture evidence, not a human visual comparison or physical-GPU certification.
