// Mouse and touch, reduced to canvas coordinates plus a click queue the loop drains.
// The canvas is a fixed 1280x720 surface scaled by CSS, so every pointer position is
// mapped back through the bounding rect.
import { HEIGHT, WIDTH } from './config.js';

export function createInput(canvas) {
  const clicks = [];
  let hover = { x: -1, y: -1 };
  let keys = [];

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    };
  }

  canvas.addEventListener('pointermove', (event) => { hover = toGame(event); });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    clicks.push(toGame(event));
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.push(event.key.toLowerCase());
  });

  return {
    takeClicks() {
      const out = clicks.splice(0, clicks.length);
      return out;
    },
    takeKeys() {
      const out = keys.splice(0, keys.length);
      return out;
    },
    hover() {
      return hover;
    },
  };
}
