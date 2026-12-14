# Component guide

Import `holopull.js` once. Call commands after `await element.whenReady()`. Listen for `holopull-event` to receive the scene name, event and payload.

## holopull-star-pull

Star Pull · Rating Gacha · [Live demo](../star-pull/index.html) · [Stage](../stage.html?c=star-pull)

`<holopull-star-pull></holopull-star-pull>`

- `pull(stars?:number):boolean`

Event `pull` carries `Prize & {stars:number; line:string; isNew:boolean; collected:number; total:number}`.

## holopull-toggle

Capsule Toggle · Switch · [Live demo](../toggle/index.html) · [Stage](../stage.html?c=toggle)

`<holopull-toggle></holopull-toggle>`

- `toggle(checked?:boolean):boolean`

Event `change` carries `{checked:boolean; sticker:Prize|null}`.

## holopull-dropzone

Capsule Dropzone · Uploader · [Live demo](../dropzone/index.html) · [Stage](../stage.html?c=dropzone)

`<holopull-dropzone></holopull-dropzone>`

- `reset():boolean`

Event `drop` carries `{name:string; size:number; tier:number; kind:string; subtitle:string}`.

## holopull-claw

Claw Select · Picker · [Live demo](../claw/index.html) · [Stage](../stage.html?c=claw)

`<holopull-claw></holopull-claw>`

- `shuffle():boolean`
- `selectSlot(slot?:number):boolean`

Event `select` carries `Prize & {slot:number}`.

## holopull-loader

Rail Loader · Progress · [Live demo](../loader/index.html) · [Stage](../stage.html?c=loader)

`<holopull-loader></holopull-loader>`

- `reload():boolean`

Event `complete` carries `{items:Array<{tier:number; id?:string; name?:string}>}`.

## holopull-plunger

Spring Plunger · Launcher · [Live demo](../plunger/index.html) · [Stage](../stage.html?c=plunger)

`<holopull-plunger></holopull-plunger>`

- `launch(power?:number):boolean`

Event `launch` carries `Prize & {power:number}`.

## holopull-orbit-dial

Orbit Dial · Precision Control · [Live demo](../orbit-dial/index.html) · [Stage](../stage.html?c=orbit-dial)

`<holopull-orbit-dial></holopull-orbit-dial>`

- `setValue(value?:number):boolean`

Event `change` carries `{value:number}`.

## holopull-prism-meter

Prism Meter · Level Control · [Live demo](../prism-meter/index.html) · [Stage](../stage.html?c=prism-meter)

`<holopull-prism-meter></holopull-prism-meter>`

- `setLevel(value?:number):boolean`

Event `change` carries `{value:number}`.

## holopull-piston-slider

Piston Slider · Linear adjustment · [Live demo](../piston-slider/index.html) · [Stage](../stage.html?c=piston-slider)

`<holopull-piston-slider></holopull-piston-slider>`

- `setValue(value?:number):boolean`

Event `change` carries `{value:number; label:string}`.

## holopull-turbine-dial

Turbine Dial · Rotary adjustment · [Live demo](../turbine-dial/index.html) · [Stage](../stage.html?c=turbine-dial)

`<holopull-turbine-dial></holopull-turbine-dial>`

- `setValue(value?:number):boolean`

Event `change` carries `{value:number; label:string}`.

## holopull-gear-stepper

Gear Stepper · Quantity control · [Live demo](../gear-stepper/index.html) · [Stage](../stage.html?c=gear-stepper)

`<holopull-gear-stepper></holopull-gear-stepper>`

- `setValue(value?:number):boolean`

Event `change` carries `{value:number; label:string}`.

## holopull-vault-lock

Vault Lock · Binary latch · [Live demo](../vault-lock/index.html) · [Stage](../stage.html?c=vault-lock)

`<holopull-vault-lock></holopull-vault-lock>`

- `setLocked(locked?:boolean):boolean`

Event `change` carries `{value:number; locked:boolean; label:string}`.

## holopull-signal-lever

Signal Lever · Three-position selector · [Live demo](../signal-lever/index.html) · [Stage](../stage.html?c=signal-lever)

`<holopull-signal-lever></holopull-signal-lever>`

- `setPosition(position?:number):boolean`

Event `change` carries `{value:number; label:string}`.

## holopull-capsule-carousel

Capsule Carousel · Five-slot selector · [Live demo](../capsule-carousel/index.html) · [Stage](../stage.html?c=capsule-carousel)

`<holopull-capsule-carousel></holopull-capsule-carousel>`

- `setIndex(index?:number):boolean`

Event `change` carries `{value:number; label:string}`.
