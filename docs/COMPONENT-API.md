# Component interaction API

All fourteen components share a browser wrapper and isolated scene documents. Import holopull.js in a browser and wait for the element's whenReady() promise before submitting a semantic command. Commands return a boolean: true means the postMessage was submitted to the current ready frame, not that the scene has accepted or completed an animation. False means no command was submitted (for example, disconnected, loading or failed). No automatic queue replays commands into a later session.

| Element | Command | Semantic event |
| --- | --- | --- |
| holopull-star-pull | pull(stars) | pull |
| holopull-toggle | toggle(checked) | change |
| holopull-dropzone | reset() | drop (on file reveal, not reset) |
| holopull-claw | shuffle(), selectSlot(slot) | select (on selection, not shuffle) |
| holopull-loader | reload() | complete |
| holopull-plunger | launch(power) | launch |
| holopull-orbit-dial | setValue(value) | change |
| holopull-prism-meter | setLevel(value) | change |
| holopull-piston-slider | setValue(value) | change |
| holopull-turbine-dial | setValue(value) | change |
| holopull-gear-stepper | setValue(value) | change |
| holopull-vault-lock | setLocked(boolean) | change |
| holopull-signal-lever | setPosition(value) | change |
| holopull-capsule-carousel | setIndex(value) | change |

The wrapper validates frame origin, source, component identity and session; semantic events are accepted only when the current scene is ready. Consumers can listen for holopull-state and inspect getSnapshot().reason on errors. A failed scene displays an accessible status and retry button; resetFrame() starts a new session. Invalid base URLs must be corrected before retry. The original two CSS controls use native range inputs and keyboard-accessible presets; a semantic change is emitted only when the normalized value changes.

The browser workflow checks all fourteen wrappers, including independent protocol doubles for the six WebGL components, and actual CSS controls. A separate matrix job initializes all fourteen real scenes with local Three.js and external network access blocked. It checks scene readiness, selected accessibility targets and a subset of real interactions; it does not establish complete animation behavior, screen-reader compatibility, GPU coverage, or exhaustive cross-browser conformance. No test artifacts or existing media are published.

The six independent mechanical additions use local CSS geometry and native inputs or buttons, without WebGL, external media or audio. Values are bounded to their control's domain; vault events additionally include locked (boolean). Reduced-motion preferences remove transitions. Original scenes and publication guards are unchanged.

## Failure and rarity behavior

Star Pull loads the selected sticker before its opening animation begins. A failed asset request leaves the control available, shows a retry message and emits no successful pull event. Retrying can load the asset again. Dropzone reward rarity is randomized independently of local file name, size and format; media classification controls the preview kind.

## Phase E component contracts

Claw's selectSlot(slot) submits a selection of tray index 0–4, rounded and bounded; invalid values fall back to 0. A selection follows the same grab/reveal path as a slot button. A shuffled or replaced selection cannot receive a delayed sticker from an earlier reveal. Plunger launch commands submitted while charging, in flight, anticipating a prize, or awaiting the next breech capsule are ignored by the scene, not queued. The weak launch at normalized power 0.15 rolls back without a success event. The boolean wrapper return still describes message submission, not completion. None of these iframe-backed elements is a form-associated native input; use the documented events and resetFrame() for host integration.
