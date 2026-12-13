# Accessibility and inclusive interaction

HoloPull provides keyboard-operable native controls alongside its 3D scenes. The embedded iframe has a title, exposes readiness through aria-busy and reports a specific error with a retry action.

## Controls

| Component | Keyboard operation |
| --- | --- |
| Star Pull | Tab to rating buttons, Enter or Space to pull, then use Pull again. Busy ratings expose aria-disabled. |
| Toggle | Tab to switch, Enter or Space to toggle. |
| Dropzone | Use Browse Your File or focused canvas Enter/Space; native file picker. |
| Claw | Choose mascot, select a slot button with Enter/Space, Escape to close; selected slot exposes aria-pressed. |
| Loader | Space pauses or replays; arrows scrub progress; R reloads; M toggles sound. |
| Plunger | Arrows adjust power, Home/End set extremes, Space/Enter charges or launches; shot preset buttons are available. |
| Orbit Dial and Prism Meter | Native range controls and value preset buttons. |
| Mechanical controls | Native range, checkbox or selector buttons according to the control. |

## Motion, sound and focus

The scene responds to the live reduced-motion preference. Some essential mechanical actions and holographic coloration remain animated. The host muted attribute overrides local sound without changing the local preference; sound buttons describe the override. Loader and Plunger announce progress milestones rather than every frame. Gallery buttons identify their component. Failure of a focused embedded scene transfers focus to its retry button.

## Verification and limits

The component suite covers actual keyboard interactions, names, selected state, focus, host and local audio state, and normal/reduced motion. Tests run in Chromium with software-rendered WebGL and local dependencies. Automated tests cannot establish comprehensive WCAG conformance, assistive-technology compatibility, or contrast across dynamic shader output. These remain explicit limitations, not certified results.
