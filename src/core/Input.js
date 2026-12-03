/**
 * Keyboard + pointer input, normalised into a simple axis.
 * - Left/right via keyboard (arrows, A/D) or pointer halves / on-screen buttons.
 * - Action (shoot/boost) via Space/W/Up or the ⚡ button.
 */
export class Input {
  constructor(target = window) {
    this.keys = new Set();
    this.pointerDir = 0;
    this.axis = 0;
    this.actionQueued = false;
    this.enabled = true;
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.target = target;
  }

  _onKeyDown(e) {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', ' ', 'a', 'd', 'w'].includes(k)) {
      e.preventDefault();
    }
    if (this.keys.has(k)) return;
    this.keys.add(k);
    if (k === ' ' || k === 'arrowup' || k === 'w') this.actionQueued = true;
  }

  _onKeyUp(e) {
    this.keys.delete(e.key.toLowerCase());
  }

  _onBlur() {
    this.keys.clear();
    this.pointerDir = 0;
  }

  setPointerDir(dir) {
    this.pointerDir = dir === 0 ? 0 : dir > 0 ? 1 : -1;
  }

  queueAction() {
    this.actionQueued = true;
  }

  /** True once per queued press. */
  consumeAction() {
    if (!this.actionQueued) return false;
    this.actionQueued = false;
    return true;
  }

  update() {
    if (!this.enabled) {
      this.axis = 0;
      this.actionQueued = false;
      return;
    }
    let dir = this.pointerDir;
    const left = this.keys.has('arrowleft') || this.keys.has('a');
    const right = this.keys.has('arrowright') || this.keys.has('d');
    if (left && !right) dir = -1;
    else if (right && !left) dir = 1;
    this.axis = dir;
  }

  destroy() {
    this.target.removeEventListener('keydown', this._onKeyDown);
    this.target.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
  }
}
