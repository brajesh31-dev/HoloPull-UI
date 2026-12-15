# Integrating HoloPull with a settings form

A HoloPull element wraps a scene in an iframe. It can present and change a value, but it does not submit a form for you. Keep one authoritative value in the host. Use HoloPull as an optional second input, not the only way to change a setting. The example uses Orbit Dial because it is a CSS scene and does not require a WebGL context.

## Decide what counts as a value change

| Signal | What it means | What the host should do |
| --- | --- | --- |
| `whenReady()` resolves | The current scene can receive commands. | Send the current host value. |
| `setValue(value)` returns `true` | The wrapper sent a command to the ready frame. | Do not treat this as confirmation that an animation finished. |
| `holopull-event` has `component: 'orbit-dial'` and `event: 'change'` | The ready scene reported a normalized change. | Validate the value, then write it to the native input. |
| `holopull-state` reports an error or disconnect | The scene cannot currently be used. | Leave the native input and submit action available. |

```mermaid
flowchart TD
    Start[Load page] --> Native[Native range and form are usable]
    Native --> Ready{Scene reports ready?}
    Ready -->|Yes| Sync[Send current value to Orbit Dial]
    Ready -->|Error or unavailable| Keep[Keep the native range usable]
    Sync --> Move[Read an event from either input]
    Move --> Host[Update the native form value]
    Host --> Submit[Read the value with FormData]
```

## Example: a settings panel

Save this next to `holopull.js` and [serve it over HTTP](INSTALLATION.md). The range input is the only named form control. The custom element can be unavailable without interrupting the form.

```html
<form id="settings">
  <label for="intensity">Intensity</label>
  <input id="intensity" name="intensity" type="range"
         min="0" max="100" step="1" value="40">
</form>
<holopull-orbit-dial id="dial"></holopull-orbit-dial>
<p id="dial-state" role="status"></p>

<script type="module">
  import './holopull.js';

  const input = document.querySelector('#intensity');
  const dial = document.querySelector('#dial');
  const status = document.querySelector('#dial-state');

  function syncToScene() {
    if (dial.getSnapshot().ready) dial.setValue(input.valueAsNumber);
  }

  function updateSceneStatus(snapshot) {
    status.textContent = snapshot.state === 'error'
      ? 'Dial unavailable. You can still use Intensity.'
      : '';
    if (snapshot.state === 'ready') syncToScene();
  }

  input.addEventListener('input', syncToScene);
  input.form.addEventListener('reset', () => setTimeout(syncToScene, 0));
  dial.addEventListener('holopull-state', ({ detail }) => updateSceneStatus(detail));
  dial.addEventListener('holopull-event', ({ detail }) => {
    if (detail.component !== 'orbit-dial' || detail.event !== 'change') return;
    const value = detail.value;
    if (Number.isInteger(value) && value >= 0 && value <= 100
        && value !== input.valueAsNumber) {
      input.valueAsNumber = value;
    }
  });

  // The scene can already be ready when listeners are attached.
  updateSceneStatus(dial.getSnapshot());
</script>
```

Read the final value with `new FormData(form).get('intensity')`. There is no implicit network request in this example. Do not dispatch a synthetic input event solely to mirror the dial: the form reads the range directly. If a framework owns the settings state, route both signals through the same state updater and skip a write when the normalized value is unchanged.

## Test before shipping

1. Adjust the native range before the scene is ready, then confirm that Orbit Dial receives the latest value when ready.
2. Change the dial in the scene, then read the form value. Check that both inputs agree without a repeated event loop.
3. Call the form's `reset()` method and check both values return to 40. The timer runs after the native reset has applied the default value.
4. In a test fixture, point the element at an invalid scene base. Confirm the status is announced and the native range remains usable by keyboard.
5. Retry with a valid scene base and confirm no old command is replayed. The host sends only its current value.
6. Check focus order, reduced motion, and the mobile layout separately. The fallback being usable does not prove every scene interaction is accessible.

See [the event contract](COMPONENT-API.md), [browser support](COMPATIBILITY.md), and [accessibility guidance](ACCESSIBILITY.md).
