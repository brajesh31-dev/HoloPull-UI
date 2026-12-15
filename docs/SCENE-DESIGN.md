# HoloPull scene design

The original mechanical choreography is part of the interface. A scene should give the person a readable starting state, input feedback, and a recognizable result. Do not substitute a visually similar animation for the semantic behavior that host code needs.

| Design question | Deciding detail |
| --- | --- |
| Should a control use WebGL? | If basic value selection is the task, favor the CSS controls. Use a 3D scene where its focal feedback is doing useful work. |
| What does a host receive? | A semantic event from the wrapper. The end of a CSS animation, shader frame color, or exposed scene DOM is not a contract. |
| Which parts must remain when motion is reduced? | The control name, state and meaning. Remove nonessential movement if you own the host, and choose a native equivalent if the iframe scene still has too much motion. |
| When should audio be silent? | When it is unnecessary for task comprehension or the host needs silent operation. The mute attribute can override the scene without changing its own preference. |
| Can I use Dropzone as my application upload? | No. It is a picker/preview scene. Implement any authorized upload, validation and progress in the host rather than treating preview as storage. |

## Review the full input sequence

1. **Before input:** can a reader tell what action is available and how to start it with a keyboard?
2. **During input:** does the component communicate the new value, progress or readiness without depending on audio alone?
3. **On completion or refusal:** does the host receive an event only for the intended action? Check the component-specific behavior rather than treating every dispatch as completion.
4. **After the result:** can the person retry or move to the next task? Repeat after a scene reset and with lower motion. Check focus return if the scene cannot load.

Use the [Component API](COMPONENT-API.md) for exact methods, [Accessibility](ACCESSIBILITY.md) for input and motion coverage, and [Compatibility](COMPATIBILITY.md) for fallback decisions. The standalone examples are independent browser experiences, not proof that a host integration is accessible.
