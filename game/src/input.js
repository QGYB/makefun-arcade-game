import { FIELD, SHIP } from './config.js';

const MOVES = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};
const ACTIONS = {
  Enter: 'confirm', Space: 'confirm', KeyR: 'restart',
  KeyP: 'pause', Escape: 'pause', KeyM: 'mute',
};

export function bindControls(canvas, toFrame, act) {
  const held = new Set();
  let aim = null;
  function point(event) {
    const { x, y } = toFrame(event.clientX, event.clientY);
    if (x < FIELD.x || x > FIELD.x + FIELD.w || y < FIELD.y || y > FIELD.y + FIELD.h) return;
    aim = { x: x - FIELD.x, y: y - FIELD.y };
  }
  window.addEventListener('keydown', event => {
    if (MOVES[event.code]) {
      held.add(event.code);
      aim = null;
    } else if (!ACTIONS[event.code]) {
      return;
    } else if (!event.repeat) {
      act(ACTIONS[event.code]);
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    aim = null;
  });
  canvas.addEventListener('pointermove', point);
  canvas.addEventListener('pointerleave', () => { aim = null; });
  canvas.addEventListener('pointerdown', event => {
    const location = toFrame(event.clientX, event.clientY);
    if (location.y >= 744 && location.x >= 1075 && location.x < 1250) {
      act('mute');
    } else {
      act('confirm');
      point(event);
    }
  });
  return {
    clear() { aim = null; },
    direction(ship, dt) {
      if (held.size) {
        let x = 0;
        let y = 0;
        for (const code of held) {
          x += MOVES[code][0];
          y += MOVES[code][1];
        }
        return [Math.sign(x), Math.sign(y)];
      }
      return aim ? [(aim.x - ship.x) / (SHIP.speed * dt), (aim.y - ship.y) / (SHIP.speed * dt)] : [0, 0];
    },
  };
}
