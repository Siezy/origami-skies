// Origami Skies — input: keyboard + mouse, captured into a plain intent object.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseDX = 0;      // accumulated mouse steering this frame
    this.pointerLocked = false;
    this.anyKeyPressed = false;

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.code);
      this.anyKeyPressed = true;
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      if (this.pointerLocked) {
        this.mouseDX += e.movementX;
        this.mouseDY = (this.mouseDY ?? 0) + e.movementY;
      }
    };
    this._onClick = () => {
      if (!this.pointerLocked) {
        this.canvas.requestPointerLock?.();
      }
    };
    this._onLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('click', this._onClick);
    document.addEventListener('pointerlockchange', this._onLockChange);
  }

  // Per-frame intent. Mouse nudges roll; keys do the rest.
  poll() {
    const k = this.keys;
    const intent = {
      pitchUp: k.has('ArrowUp') || k.has('KeyW'),
      pitchDown: k.has('ArrowDown') || k.has('KeyS'),
      rollLeft: k.has('ArrowLeft') || k.has('KeyA'),
      rollRight: k.has('ArrowRight') || k.has('KeyD'),
      throttleUp: k.has('ShiftLeft') || k.has('ShiftRight') || k.has('Equal'),
      throttleDown: k.has('ControlLeft') || k.has('ControlRight') || k.has('Minus'),
      boost: k.has('Space'),
      brake: k.has('KeyB'),
      mouseSteer: this.mouseDX,
      restart: k.has('KeyR'),
    };
    this.mouseDX = 0;
    return intent;
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    document.removeEventListener('pointerlockchange', this._onLockChange);
  }
}
