/**
 * HoloPull — Zero-Build Web Components (Custom Elements)
 * MIT License · https://github.com/brajesh31-dev/HoloPull-UI
 *
 * Registers fourteen Custom Elements: six WebGL scenes and eight CSS controls.
 *   <holopull-star-pull>  — emits 'pull'     · .pull(stars = 5)
 *   <holopull-toggle>     — emits 'change'   · .toggle()
 *   <holopull-dropzone>   — emits 'drop'     · .reset()
 *   <holopull-claw>       — emits 'select'   · .shuffle()
 *   <holopull-loader>     — emits 'complete' · .reload()
 *   <holopull-plunger>    — emits 'launch'   · .launch(power = 0.95)
 *
 * Every component also bubbles a unified 'holopull-event' CustomEvent
 * with detail: { component, event, ...payload }.
 */

import { normalizeMechanicalValue } from './engine/mechanical-model.js';
import { normalizeTheme, normalizeLevel } from './engine/control-utils.js';
import { normalizeStars, normalizePower, normalizeWake, boundedNumber } from './engine/interaction.js';

let defaultBaseUrl = new URL('.', import.meta.url).href;

/** Normalize an explicit HTTP(S) scene directory, not a document URL. */
export function normalizeSceneBase(url, relativeTo = globalThis.document?.baseURI) {
  if (typeof url !== 'string' || !url.trim()) throw new TypeError('Scene base must be a nonempty URL');
  const base = new URL(url.trim(), relativeTo);
  if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash)
    throw new TypeError('Scene base must be an HTTP(S) directory without credentials, query or fragment');
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return base.href;
}

/** Override the base URL used to resolve ./<slug>/index.html */
export function setHoloPullBaseUrl(url) {
  defaultBaseUrl = normalizeSceneBase(url);
}

export const HOLOPULL_COMPONENTS = Object.freeze({
  'holopull-star-pull': { slug: 'star-pull', title: 'Star Pull · Rating Gacha',     defaultHeight: '540px', event: 'pull' },
  'holopull-toggle':    { slug: 'toggle',    title: 'Capsule Toggle · Switch',      defaultHeight: '500px', event: 'change' },
  'holopull-dropzone':  { slug: 'dropzone',  title: 'Capsule Dropzone · Uploader',  defaultHeight: '540px', event: 'drop' },
  'holopull-claw':      { slug: 'claw',      title: 'Claw Select · Picker',         defaultHeight: '540px', event: 'select' },
  'holopull-loader':    { slug: 'loader',    title: 'Rail Loader · Progress',       defaultHeight: '520px', event: 'complete' },
  'holopull-plunger':   { slug: 'plunger',   title: 'Spring Plunger · Launcher',    defaultHeight: '540px', event: 'launch' },
  'holopull-orbit-dial': { slug: 'orbit-dial', title: 'Orbit Dial · Precision Control', defaultHeight: '420px', event: 'change' },
  'holopull-prism-meter': { slug: 'prism-meter', title: 'Prism Meter · Level Control', defaultHeight: '420px', event: 'change' },
  'holopull-piston-slider': {"slug":"piston-slider","title":"Piston Slider · Linear adjustment","defaultHeight":"440px","event":"change"},
  'holopull-turbine-dial': {"slug":"turbine-dial","title":"Turbine Dial · Rotary adjustment","defaultHeight":"440px","event":"change"},
  'holopull-gear-stepper': {"slug":"gear-stepper","title":"Gear Stepper · Quantity control","defaultHeight":"440px","event":"change"},
  'holopull-vault-lock': {"slug":"vault-lock","title":"Vault Lock · Binary latch","defaultHeight":"440px","event":"change"},
  'holopull-signal-lever': {"slug":"signal-lever","title":"Signal Lever · Three-position selector","defaultHeight":"440px","event":"change"},
  'holopull-capsule-carousel': {"slug":"capsule-carousel","title":"Capsule Carousel · Five-slot selector","defaultHeight":"440px","event":"change"}
});

for (const metadata of Object.values(HOLOPULL_COMPONENTS)) Object.freeze(metadata);

function formatCssSize(val) {
  if (!val) return '';
  const s = String(val).trim();
  return /^\d+(\.\d+)?$/.test(s) ? `${s}px` : s;
}

export class HoloPullElement extends (globalThis.HTMLElement ?? class {}) {
  static get observedAttributes() {
    return ['width', 'height', 'grid', 'borderless', 'base', 'lazy', 'title', 'muted'];
  }

  constructor() {
    super();
    this._iframe = null;
    this._lastDetail = null;
    this._state = 'idle';
    this._reason = null;
    this._sceneUrl = null;
    this._session = 0;
    this._connected = false;
    this._readyTimer = null;
    this._onFrameLoad = () => {
      if (this._connected && this._state === 'loading') this._startReadyTimer();
    };
    this._onMessage = this._onMessage.bind(this);
    this._onWakeHover = () => this.wake(4500);
    this._onWakeInteract = () => this.wake(6500);

    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host {
          display: block;
          width: 100%;
          height: var(--holopull-default-height, 440px);
          border-radius: var(--holopull-radius, 22px);
          border: var(--holopull-border, 2.8px solid #3d2470);
          box-shadow: var(--holopull-shadow, 0 6px 0 #3d2470);
          background: #ffffff;
          overflow: hidden;
          box-sizing: border-box;
          contain: layout style;
        }
        :host([theme="mint"]) { --holopull-border: 2.8px solid #176b58; --holopull-shadow: 0 6px 0 #176b58; background:#dcfce7; }
        :host([theme="midnight"]) { --holopull-border: 2.8px solid #8275d0; --holopull-shadow: 0 6px 0 #40327a; background:#19152e; }
        :host([borderless]) {
          border: none;
          border-radius: 0;
          box-shadow: none;
        }
        [hidden] { display: none !important; }
        .unavailable { height:100%; display:grid; place-content:center; gap:12px; padding:16px; box-sizing:border-box; text-align:center; color:#3d2470; background:#fff; font:500 14px system-ui; }
        .unavailable button { justify-self:center; font:inherit; color:inherit; background:#faf7ff; border:2px solid currentColor; border-radius:12px; padding:8px 16px; cursor:pointer; }
        .unavailable button:focus-visible { outline:3px solid #8055c8; outline-offset:3px; }
        iframe {
          display: block;
          width: 100%;
          height: 100%;
          border: 0;
          background: #ffffff;
        }
      </style>
      <iframe allow="autoplay"></iframe>
      <div class="unavailable" hidden>
        <span role="status">Demo unavailable.</span>
        <button type="button">Retry demo</button>
      </div>
    `;
    this._iframe = shadow.querySelector('iframe');
    this._fallback = shadow.querySelector('.unavailable');
    this._fallback.querySelector('button').addEventListener('click', () => this.resetFrame());
  }

  get _meta() {
    return HOLOPULL_COMPONENTS[this.tagName.toLowerCase()];
  }

  get lastDetail() {
    return this._lastDetail === null ? null : structuredClone(this._lastDetail);
  }

  /** Scene module status (not an asset or GPU health guarantee). */
  get state() { return this._state; }
  get ready() { return this._state === 'ready'; }

  /** Await module readiness; this does not wait for an animation or asset load. */
  whenReady({ timeout = 30000, signal } = {}) {
    if (!Number.isFinite(timeout) || timeout < 0 || timeout > 120000)
      return Promise.reject(new RangeError('timeout must be between 0 and 120000 ms'));
    if (signal?.aborted) return Promise.reject(signal.reason);
    if (this.ready) return Promise.resolve(this);
    if (this.state === 'error' || this.state === 'disconnected')
      return Promise.reject(new Error('Scene is ' + this.state));
    return new Promise((resolve, reject) => {
      let timer;
      const finish = (success, reason) => {
        clearTimeout(timer);
        this.removeEventListener('holopull-state', changed);
        signal?.removeEventListener('abort', aborted);
        if (success) resolve(this); else reject(reason);
      };
      const changed = event => {
        if (event.target !== this) return;
        if (event.detail.state === 'ready') finish(true);
        else if (event.detail.state === 'error' || event.detail.state === 'disconnected')
          finish(false, new Error(event.detail.reason || 'Scene is ' + event.detail.state));
      };
      const aborted = () => finish(false, signal.reason);
      this.addEventListener('holopull-state', changed);
      signal?.addEventListener('abort', aborted, { once: true });
      timer = setTimeout(() => finish(false, new Error('Readiness wait timed out')), timeout);
    });
  }

  /** A copy of the current component metadata and lifecycle snapshot. */
  getSnapshot() {
    return { component: this._meta?.slug ?? null, state: this.state,
      ready: this.ready, session: this._session, reason: this._reason,
      lastDetail: this._lastDetail === null ? null : structuredClone(this._lastDetail) };
  }

  _setState(state, reason = null) {
    if (this._state === state && this._reason === reason) return;
    this._state = state;
    this._reason = reason;
    const hadFrameFocus = this.shadowRoot.activeElement === this._iframe;
    this._fallback.hidden = state !== 'error';
    if (state === 'error') {
      this._fallback.querySelector('[role=status]').textContent = reason === 'webgl-unavailable' ? 'Demo unavailable. WebGL 2 support is required.' : reason === 'invalid-scene-base' ? 'Demo unavailable. The scene address is invalid.' : 'Demo unavailable. Try again.';
    }
    this._iframe.hidden = state === 'error';
    if (state === 'error' && hadFrameFocus) this._fallback.querySelector('button').focus();
    this.setAttribute('aria-busy', state === 'loading' ? 'true' : 'false');
    this.dispatchEvent(new CustomEvent('holopull-state', {
      detail: { component: this._meta?.slug, state, reason }, bubbles: true, composed: true
    }));
  }

  _clearReadyTimer() {
    if (this._readyTimer !== null) clearTimeout(this._readyTimer);
    this._readyTimer = null;
  }

  _startReadyTimer() {
    this._clearReadyTimer();
    const session = this._session;
    this._readyTimer = setTimeout(() => {
      this._readyTimer = null;
      if (this._connected && this._session === session && this._state === 'loading') {
        this._setState('error', 'scene-ready-timeout');
      }
    }, 30000);
  }

  _navigate(url) {
    this._clearReadyTimer();
    this._lastDetail = null;
    this._sceneUrl = url;
    const session = ++this._session;
    const target = new URL(url);
    target.searchParams.set('hp-session', String(session));
    if (this.hasAttribute('muted')) target.searchParams.set('hp-muted', '1');
    this._iframe.src = target.href;
    if (!this.hasAttribute('lazy')) this._startReadyTimer();
    this._setState('loading');
  }

  connectedCallback() {
    if (this._connected) return;
    this._connected = true;
    const meta = this._meta;
    if (meta) {
      this.style.setProperty('--holopull-default-height', meta.defaultHeight);
      this._iframe.title = this.getAttribute('title') || meta.title;
    }
    this._applySize();
    window.addEventListener('message', this._onMessage);
    this._iframe.addEventListener('load', this._onFrameLoad);
    this.addEventListener('pointerenter', this._onWakeHover, { passive: true });
    this.addEventListener('pointerdown', this._onWakeInteract, { passive: true });
    this.addEventListener('dragover', this._onWakeInteract, { passive: true });
    this.addEventListener('focusin', this._onWakeInteract, { passive: true });
    // Navigation emits state synchronously; listeners must already be installed so
    // a consumer that disconnects on loading/error can remove every listener.
    this._syncSrc();
  }

  disconnectedCallback() {
    if (!this._connected) return;
    this._connected = false;
    this._clearReadyTimer();
    this._iframe.removeEventListener('load', this._onFrameLoad);
    window.removeEventListener('message', this._onMessage);
    this.removeEventListener('pointerenter', this._onWakeHover);
    this.removeEventListener('pointerdown', this._onWakeInteract);
    this.removeEventListener('dragover', this._onWakeInteract);
    this.removeEventListener('focusin', this._onWakeInteract);
    this._sceneUrl = null;
    this._lastDetail = null;
    this._iframe.src = 'about:blank';
    this._setState('disconnected');
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal === newVal) return;
    if (name === 'width' || name === 'height') {
      this._applySize();
    } else if (name === 'muted') {
      if (this._connected) this.post({ type: 'hp:mute', muted: newVal !== null });
    } else if (name === 'title' && this._iframe && this._meta) {
      this._iframe.title = newVal || this._meta.title;
    } else if (this.isConnected && (name === 'grid' || name === 'base' || name === 'lazy')) {
      this._syncSrc();
    }
  }

  _applySize() {
    const w = formatCssSize(this.getAttribute('width'));
    const h = formatCssSize(this.getAttribute('height'));
    if (w) this.style.width = w;
    else this.style.removeProperty('width');
    if (h) this.style.height = h;
    else this.style.removeProperty('height');
  }

  _componentUrl(bust = false) {
    const meta = this._meta;
    if (!meta) return 'about:blank';
    const explicit = this.getAttribute('base');
    const base = explicit === null ? defaultBaseUrl : normalizeSceneBase(explicit);
    const url = new URL(`${meta.slug}/index.html`, base);
    if (this.hasAttribute('grid')) url.searchParams.set('grid', '1');
    if (bust) url.searchParams.set('r', String(Date.now()));
    return url.href;
  }

  _syncSrc(force = false) {
    if (!this._iframe) return;
    const lazy = this.hasAttribute('lazy');
    if (lazy) this._iframe.loading = 'lazy';
    else this._iframe.removeAttribute('loading');
    let next;
    try {
      next = this._componentUrl(false);
    } catch {
      this._clearReadyTimer();
      this._session++;
      this._sceneUrl = null;
      this._lastDetail = null;
      this._iframe.src = 'about:blank';
      this._setState('error', 'invalid-scene-base');
      return;
    }
    if (force || this._sceneUrl !== next) this._navigate(next);
    else if (!lazy && this._state === 'loading' && this._readyTimer === null) this._startReadyTimer();
  }

  _onMessage(e) {
    if (!this._iframe || e.source !== this._iframe.contentWindow) return;
    const data = e.data;
    const meta = this._meta;
    if (!meta || !data || data.component !== meta.slug) return;
    const expectedOrigin = new URL(this._iframe.src, document.baseURI).origin;
    if (expectedOrigin === 'null' || e.origin !== expectedOrigin) return;
    if (data.type === 'hp:error') {
      if (!this._connected || this._state !== 'loading' || data.session !== String(this._session) ||
          data.reason !== 'webgl-unavailable') return;
      this._clearReadyTimer();
      this._setState('error', 'webgl-unavailable');
      return;
    }
    if (data.type === 'hp:ready') {
      if (!this._connected || this._state !== 'loading' || typeof data.session !== 'string' || data.session !== String(this._session)) return;
      this._clearReadyTimer();
      const session = this._session;
      this._setState('ready');
      if (this._connected && this._session === session)
        this.post({ type: 'hp:mute', muted: this.hasAttribute('muted') });
      return;
    }
    if (data.type !== 'hp:event' || data.event !== meta.event || !this._connected || !this.ready ||
        typeof data.session !== 'string' || data.session !== String(this._session)) return;

    const detail = data.detail && typeof data.detail === 'object' && !Array.isArray(data.detail) ? { ...data.detail } : {};
    const session = this._session;
    // Independent payloads prevent a listener from mutating stored state or the next event.
    this._lastDetail = structuredClone(detail);
    const unified = { ...structuredClone(detail), component: meta.slug, event: meta.event };

    if (data.event) {
      this.dispatchEvent(new CustomEvent(data.event, {
        detail,
        bubbles: true,
        composed: true,
      }));
    }
    // A synchronous listener can reset or disconnect the host.
    if (!this._connected || session !== this._session) return;
    this.dispatchEvent(new CustomEvent('holopull-event', {
      detail: unified,
      bubbles: true,
      composed: true,
    }));
  }

  /** Send a message directly to the component iframe; true means submitted, not acknowledged. */
  post(message) {
    try {
      if (!this._connected || !this._iframe?.contentWindow || !this._sceneUrl || this._state === 'error') return false;
      const origin = new URL(this._iframe.src, document.baseURI).origin;
      if (origin === 'null') return false;
      this._iframe.contentWindow.postMessage(message, origin);
      return true;
    } catch { return false; }
  }

  /** Mute or unmute the live scene master without changing offline exports. */
  setMuted(value) { this.toggleAttribute('muted', value === true); }

  /** Apply a named host-frame theme; scene artwork is not recolored. */
  setTheme(value) { this.setAttribute('theme', normalizeTheme(value)); }

  /** Submit a semantic command only after the current scene is ready. */
  _command(message, wakeMs = 5000) {
    if (!this.ready || !this._connected) return false;
    this.wake(wakeMs);
    return this.post(message);
  }

  /** Temporarily boost frame pacing to 60fps when running in `grid` mode */
  wake(ms = 5000) {
    return this.post({ type: 'hp:hot', ms: normalizeWake(ms) });
  }

  /** Hard-reload the underlying component scene */
  resetFrame() {
    if (!this._connected || !this._iframe) return false;
    this._syncSrc(true);
    return this._state !== 'error';
  }
}

export class HoloPullStarPullElement extends HoloPullElement {
  /** Trigger a 1★–5★ capsule pull programmatically */
  pull(stars = 5) {
    return this._command({ type: 'hp:pull', stars: normalizeStars(stars) }, 8000);
  }
}

export class HoloPullToggleElement extends HoloPullElement {
  /** Flip the 3D capsule toggle switch programmatically */
  toggle(checked) {
    return this._command({ type: 'hp:toggle', ...(typeof checked === 'boolean' ? { checked } : {}) });
  }
}

export class HoloPullDropzoneElement extends HoloPullElement {
  /** Clear the glass dropzone chamber back to idle */
  reset() {
    return this._command({ type: 'hp:reset' });
  }
}

export class HoloPullClawElement extends HoloPullElement {
  /** Shuffle the 5 claw tray capsules with fresh random stickers */
  shuffle() {
    return this._command({ type: 'hp:shuffle' });
  }

  /** Select a zero-based tray slot using the same interaction as its button. */
  selectSlot(slot = 0) {
    return this._command({ type: 'hp:select-slot', slot: Math.round(boundedNumber(slot, 0, 0, 4)) }, 8000);
  }
}

export class HoloPullLoaderElement extends HoloPullElement {
  /** Replay the 5-capsule rail loading & pop sequence */
  reload() {
    return this._command({ type: 'hp:reload' }, 8000);
  }
}

export class HoloPullPlungerElement extends HoloPullElement {
  /** Launch the loaded breech capsule (power: 0.15..1.0) */
  launch(power = 0.95) {
    return this._command({ type: 'hp:launch', power: normalizePower(power) }, 8000);
  }
}

export class HoloPullOrbitDialElement extends HoloPullElement {
  setValue(value = 50) {
    return this._command({ type: 'hp:orbit', value: normalizeLevel(value) }, 4500);
  }
}

export class HoloPullPrismMeterElement extends HoloPullElement {
  setLevel(value = 50) {
    return this._command({ type: 'hp:prism', value: normalizeLevel(value) }, 4500);
  }
}

export class HoloPullPistonSliderElement extends HoloPullElement {
  setValue(value = 50) {
    return this._command({ type: 'hp:mechanical', value: normalizeMechanicalValue('piston-slider', value) });
  }
}

export class HoloPullTurbineDialElement extends HoloPullElement {
  setValue(value = 50) {
    return this._command({ type: 'hp:mechanical', value: normalizeMechanicalValue('turbine-dial', value) });
  }
}

export class HoloPullGearStepperElement extends HoloPullElement {
  setValue(value = 5) {
    return this._command({ type: 'hp:mechanical', value: normalizeMechanicalValue('gear-stepper', value) });
  }
}

export class HoloPullVaultLockElement extends HoloPullElement {
  setLocked(value = false) {
    return this._command({ type: 'hp:mechanical', value: normalizeMechanicalValue('vault-lock', value) });
  }
}

export class HoloPullSignalLeverElement extends HoloPullElement {
  setPosition(value = 0) {
    return this._command({ type: 'hp:mechanical', value: normalizeMechanicalValue('signal-lever', value) });
  }
}

export class HoloPullCapsuleCarouselElement extends HoloPullElement {
  setIndex(value = 0) {
    return this._command({ type: 'hp:mechanical', value: normalizeMechanicalValue('capsule-carousel', value) });
  }
}

const ELEMENT_CLASSES = {
  'holopull-star-pull': HoloPullStarPullElement,
  'holopull-toggle':    HoloPullToggleElement,
  'holopull-dropzone':  HoloPullDropzoneElement,
  'holopull-claw':      HoloPullClawElement,
  'holopull-loader':    HoloPullLoaderElement,
  'holopull-plunger':   HoloPullPlungerElement,
  'holopull-orbit-dial': HoloPullOrbitDialElement,
  'holopull-prism-meter': HoloPullPrismMeterElement,
  'holopull-piston-slider': HoloPullPistonSliderElement,
  'holopull-turbine-dial': HoloPullTurbineDialElement,
  'holopull-gear-stepper': HoloPullGearStepperElement,
  'holopull-vault-lock': HoloPullVaultLockElement,
  'holopull-signal-lever': HoloPullSignalLeverElement,
  'holopull-capsule-carousel': HoloPullCapsuleCarouselElement,
};

/** Register all HoloPull Custom Elements (called automatically on import) */
export function registerHoloPullElements() {
  if (typeof customElements === 'undefined') return;
  for (const [tag, Cls] of Object.entries(ELEMENT_CLASSES)) {
    if (!customElements.get(tag)) customElements.define(tag, Cls);
  }
}

registerHoloPullElements();
