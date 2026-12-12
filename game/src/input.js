'use strict';
/* Keyboard + mouse. Movement keys cancel click-to-walk; clicks hand the
   game a tile target and main.js pathfinds to it. */
window.PCG = window.PCG || {};

PCG.input = {
  keys: new Set(),
  clickTile: null,
  pressed: new Set(),
  attach(canvas, toTile) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
      PCG.sound.ensure();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('mousedown', (e) => {
      PCG.sound.ensure();
      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (PCG.VIEW.width / rect.width);
      const py = (e.clientY - rect.top) * (PCG.VIEW.height / rect.height);
      this.clickTile = toTile(px, py);
      this.pressed.add('click');
    });
  },
  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  },
  wasPressed(key) { return this.pressed.has(key); },
  endFrame() { this.pressed.clear(); this.clickTile = null; }
};
