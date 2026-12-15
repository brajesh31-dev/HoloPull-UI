# Runtime compatibility

| Surface | Requirements | Host fallback |
| --- | --- | --- |
| Eight CSS controls | Custom elements, JavaScript modules, and the shipped scene assets over HTTP | Keep a labeled native input if the selection is required to finish the task. |
| Six WebGL scenes | Browser graphics support for WebGL 2, floating-point color attachments, and sufficient draw buffers; pinned Three.js is resolved via the scene import map | Check the wrapper's failure and retry state. Prefer an equivalent CSS/native control when GPU or external dependencies are unavailable. |
| Wrapper and package | Preserve the module path and all scene/asset directories; do not render the iframe implementation on the server | Imports and browser instantiation are different checks. Instantiate on the client and await scene readiness. |
| Hosted demo | Static GitHub Pages, with optional font requests in some scenes | The standalone package still needs its complete relative file tree. Do not assume a CDN script turns a disconnected checkout into an offline scene. |

A headless Chromium pass with software WebGL does not prove physical GPU compatibility, browser coverage or optimal mobile performance. Record browser, OS, device, component route and whether direct and embedded paths behave the same. If the wrapper shows a readiness or error reason, preserve it in a report without including private media. See [Testing](TESTING.md) for the actual matrix.
