// Keyboard + mouse, translated into game verbs. Hold = charge / reel,
// a fresh press = hook / confirm; the rest are single-key commands.
export class Input {
  constructor(canvas, onCommand) {
    this.keys = new Set();
    this.holding = false;          // space or mouse currently down
    this.mouse = { x: 0, y: 0 };
    this.onCommand = onCommand;

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === ' ') { e.preventDefault(); this.pressHold(); }
      else this.onCommand(k);
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (k === ' ') this.releaseHold();
    });
    canvas.addEventListener('pointerdown', (e) => {
      this.updateMouse(canvas, e);
      this.pressHold();
    });
    window.addEventListener('pointerup', () => this.releaseHold());
    canvas.addEventListener('pointermove', (e) => this.updateMouse(canvas, e));
  }

  updateMouse(canvas, e) {
    const r = canvas.getBoundingClientRect();
    this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  }

  pressHold() {
    if (this.holding) return;
    this.holding = true;
    this.onCommand('hold-start');
  }

  releaseHold() {
    if (!this.holding) return;
    this.holding = false;
    this.onCommand('hold-end');
  }
}
