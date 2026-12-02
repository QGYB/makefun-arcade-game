import { FRAME, FIELD, INK, FAULT_HALF, MODES, CHAIN_TIME, SHIP, digits } from './config.js';
import { faultCell, faultName } from './faults.js';

const MONO = 'monospace';
const SANS = 'system-ui, sans-serif';

export function createRenderer(canvas) {
  const g = canvas.getContext('2d', { alpha: false });
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };

  function fill(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }

  function stroke(x, y, w, h, color) {
    g.strokeStyle = color;
    g.lineWidth = 1;
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }

  function line(points, color, width = 1) {
    g.beginPath();
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }

  function shape(points, color) {
    g.beginPath();
    g.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  function ring(x, y, radius, color, width = 1) {
    g.beginPath();
    g.arc(x, y, radius, 0, Math.PI * 2);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }

  function label(value, x, y, size, color = INK.text, options = {}) {
    const { align = 'left', face = MONO, weight = 700 } = options;
    g.textAlign = align;
    g.font = weight + ' ' + size + 'px ' + face;
    g.fillStyle = color;
    g.fillText(value, x, y);
  }

  function diamond(x, y, radius, color) {
    shape([[x, y - radius], [x + radius, y], [x, y + radius], [x - radius, y]], color);
  }

  function shipSprite(x, y, angle, scale = 1, flare = 0) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);
    shape([[-10, -5], [-25 - flare, 0], [-10, 5]], INK.teal);
    shape([[19, 0], [-4, -14], [-15, -13], [-10, 0], [-15, 13], [-4, 14]], INK.cyan);
    shape([[12, 0], [-3, -8], [-8, 0], [-3, 8]], '#246059');
    shape([[5, 0], [-1, -4], [-6, 0], [-1, 4]], '#e9fff0');
    g.restore();
  }

  function header(run, best) {
    fill(0, 0, 1280, 7, INK.cyan);
    diamond(54, 62, 17, INK.cyan);
    line([[45, 65], [52, 65], [55, 55], [59, 60], [63, 60]], INK.shell, 2);
    label('FAULT COURIER', 81, 59, 25, INK.text, { face: SANS, weight: 900 });
    label('SEISMIC DELIVERY UNIT', 82, 84, 15, INK.soft);
    line([[354, 28], [354, 103]], INK.edge);
    line([[632, 28], [632, 103]], INK.edge);
    line([[965, 28], [965, 103]], INK.edge);
    label('SCORE', 380, 43, 17, INK.cyan);
    label(digits(run.score, 7), 377, 93, 48);
    label('WAVE ' + digits(run.wave), 659, 56, 27);
    label(MODES[(run.wave - 1) % MODES.length].toUpperCase(), 660, 83, 16,
      run.wave % 5 === 0 ? INK.light : INK.soft);
    label('LIVES  ' + digits(run.lives), 990, 48, 20);
    for (let i = 0; i < SHIP.shields; i++) diamond(998 + i * 24, 76, 8, i < run.lives ? INK.cyan : INK.edge);
    label('BEST', 1242, 48, 15, INK.soft, { align: 'right' });
    label(digits(best, 6), 1242, 78, 20, INK.text, { align: 'right' });
    line([[38, 112], [1242, 112]], INK.edge);
  }

  function cartography() {
    fill(0, 0, FIELD.w, FIELD.h, INK.field);
    for (let x = 24; x < FIELD.w; x += 34) {
      for (let y = 23; y < FIELD.h; y += 34) fill(x, y, 2, 2, '#304643');
    }
    for (const [x, y, a, b, tilt] of [[109, 130, 103, 55, -0.5], [801, 458, 112, 65, -0.56],
      [403, 359, 144, 55, 0.52], [702, 86, 68, 40, 0.18]]) {
      g.strokeStyle = '#263d3a';
      g.lineWidth = 1;
      for (let i = 1; i <= 6; i++) {
        g.beginPath();
        g.ellipse(x, y, a * i / 3, b * i / 3, tilt, 0, Math.PI * 2);
        g.stroke();
      }
    }
    line([[0, FIELD.h / 2], [FIELD.w, FIELD.h / 2]], '#344a44');
    line([[FIELD.w / 2, 0], [FIELD.w / 2, FIELD.h]], '#344a44');
    for (const [tag, x, y] of [['NW', 18, 29], ['NE', 882, 29], ['SW', 18, 561], ['SE', 882, 561]]) {
      label(tag, x, y, 13, '#6c8a80');
    }
  }

  function movingFault(fault, time) {
    const warning = fault.age < fault.lead;
    g.save();
    if (fault.axis === 'y') g.transform(0, 1, 1, 0, 0, 0);
    const p = warning ? (fault.direction > 0 ? 8 : fault.length - 8) : fault.position;
    const low = fault.gap - fault.halfGap;
    const high = fault.gap + fault.halfGap;
    for (const [a, b] of [[0, low], [high, fault.across]]) {
      if (warning) {
        fill(p - 7, a, 14, b - a, '#703b2f');
        g.setLineDash([8, 8]);
        line([[p, a], [p, b]], INK.light, 2);
        g.setLineDash([]);
        const tip = p + 27 * fault.direction;
        for (let y = a + 27; y < b - 8; y += 61) {
          line([[p, y - 9], [tip, y], [p, y + 9]], INK.hot, 2);
        }
        continue;
      }
      fill(p - 19, a, 38, b - a, '#622e26');
      fill(p - FAULT_HALF, a, FAULT_HALF * 2, b - a, INK.hot);
      fill(p - 2, a, 4, b - a, INK.light);
      g.save();
      g.beginPath();
      g.rect(p - 11, a, 22, b - a);
      g.clip();
      for (let y = a - 10; y < b + 17; y += 16) {
        line([[p - 12, y + 7], [p + 12, y - 7]], '#a6402c', 2);
      }
      g.restore();
    }
    const guide = warning ? '#8a7055' : INK.cyan;
    g.setLineDash([3, 7]);
    line([[p, low + 6], [p, high - 6]], guide, 1);
    g.setLineDash([]);
    for (const sign of [-1, 1]) {
      const y = fault.gap + sign * fault.halfGap;
      line([[p - 15, y], [p + 15, y]], warning ? INK.light : '#fff0a2', 3);
    }
    if (!fault.collected && !fault.passed && !warning) {
      const y = faultCell(fault);
      ring(p, y, 17 + Math.sin(time * 9) * 2, '#b7a257');
      diamond(p, y, 12, INK.gold);
      diamond(p, y, 5, '#735422');
    }
    g.restore();
  }

  function drawEffects(run) {
    for (const effect of run.effects) {
      const age = run.time - effect.at;
      const hit = effect.type === 'hit';
      const color = hit ? INK.hot : effect.type === 'cell' ? INK.gold : INK.cyan;
      g.globalAlpha = Math.max(0, 1 - age / 1.1);
      ring(effect.x, effect.y, 12 + age * (hit ? 106 : 52), color, hit ? 3 : 2);
      for (let i = 0; i < (hit ? 19 : 8); i++) {
        const angle = i * 2.4 + effect.id;
        const distance = 12 + age * (45 + (i % 5) * 19);
        diamond(effect.x + Math.cos(angle) * distance, effect.y + Math.sin(angle) * distance, 2 + i % 3, color);
      }
      if (!hit) {
        const nearRight = effect.x > FIELD.w - 100;
        const y = Math.max(28, effect.y - 12 - age * 38);
        label('+' + effect.points, effect.x + (nearRight ? -17 : 17), y, 22, color,
          { align: nearRight ? 'right' : 'left' });
      }
    }
    g.globalAlpha = 1;
  }

  function drawArena(run) {
    g.save();
    g.translate(FIELD.x, FIELD.y);
    g.beginPath();
    g.rect(0, 0, FIELD.w, FIELD.h);
    g.clip();
    const sinceHit = run.damage ? run.time - run.damage.at : 2;
    const shake = sinceHit < 0.26 ? 5 * (1 - sinceHit / 0.26) : 0;
    cartography();
    g.translate(shake * Math.sin(run.time * 141), shake * Math.cos(run.time * 119));
    for (const fault of run.faults) movingFault(fault, run.time);
    for (const point of run.trail) {
      const alpha = Math.max(0, 1 - (run.time - point.at) * 2.4);
      g.globalAlpha = alpha * 0.63;
      diamond(point.x, point.y, 3 + alpha * 5, INK.teal);
    }
    g.globalAlpha = 1;
    const { x, y, angle, grace } = run.ship;
    if (run.lives) {
      ring(x, y, grace ? 26 : 21, grace ? INK.light : '#468777', 1.5);
      g.globalAlpha = grace && Math.floor(run.time * 15) % 2 ? 0.48 : 1;
      shipSprite(x, y, angle, 1, 5 + Math.sin(run.time * 28) * 4);
      g.globalAlpha = 1;
    }
    drawEffects(run);
    g.restore();
    stroke(FIELD.x, FIELD.y, FIELD.w, FIELD.h, INK.edge);
  }

  function sidebar(run) {
    const x = 986;
    fill(x, 138, 256, 175, INK.panel);
    stroke(x, 138, 256, 175, INK.edge);
    label('CHARGE CHAIN', x + 18, 169, 17, INK.soft);
    label('×' + Math.max(1, run.chain), x + 14, 244, 74, INK.gold, { face: SANS, weight: 900 });
    label('5 MAX', x + 235, 231, 15, INK.soft, { align: 'right' });
    fill(x + 18, 266, 220, 7, '#3d4632');
    fill(x + 18, 266, 220 * run.chainTime / CHAIN_TIME, 7, INK.gold);
    label('EDGE CELLS', x + 18, 296, 15, INK.soft);
    label(digits(run.cells), x + 237, 296, 17, INK.gold, { align: 'right' });

    label('FAULT TRACKER', x, 351, 18, INK.cyan);
    const faults = run.faults.filter(fault => !fault.passed)
      .sort((a, b) => Number(a.age >= a.lead) - Number(b.age >= b.lead)).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const y = 365 + i * 53;
      const fault = faults[i];
      fill(x, y, 256, 45, INK.panel);
      stroke(x, y, 256, 45, INK.edge);
      diamond(x + 18, y + 22, 5, fault ? INK.hot : INK.faded);
      label(fault ? faultName(fault).toUpperCase() : 'CLEAR', x + 32, y + 27, 15, fault ? INK.text : INK.faded);
      if (fault) label(fault.age < fault.lead ? 'INBOUND' : 'LIVE', x + 240, y + 27, 13,
        fault.age < fault.lead ? INK.light : INK.hot, { align: 'right' });
    }
    line([[x, 540], [x + 256, 540]], INK.edge);
    label('FIELD GUIDE', x, 569, 17, INK.soft);
    diamond(x + 10, 598, 8, INK.cyan);
    label('Courier', x + 33, 603, 17);
    diamond(x + 10, 637, 8, INK.gold);
    label('Charge cell', x + 33, 642, 17);
    fill(x + 2, 671, 16, 10, INK.hot);
    label('Active fault', x + 33, 681, 17);
  }

  function panel(x, y, w, h, accent) {
    fill(x + 8, y + 10, w, h, '#0b1415');
    fill(x, y, w, h, INK.panel);
    stroke(x, y, w, h, INK.edge);
    fill(x, y, 6, h, accent);
  }

  function banner(text, x, y, w, color) {
    fill(x, y, w, 42, color);
    label(text, x + w / 2, y + 27, 17, INK.shell, { align: 'center' });
  }

  function title() {
    panel(89, 199, 822, 463, INK.cyan);
    label('SEISMIC DELIVERY', 130, 250, 17, INK.cyan);
    label('FAULT', 123, 354, 108, INK.text, { face: SANS, weight: 950 });
    label('COURIER', 123, 447, 108, INK.text, { face: SANS, weight: 950 });
    ring(754, 362, 100, INK.edge, 1);
    ring(754, 362, 79, INK.edge, 1);
    ring(754, 362, 58, '#56736a', 1);
    shipSprite(754, 362, -0.55, 3.4, 10);
    line([[130, 478], [870, 478]], INK.edge);
    label('Thread the gaps.', 130, 519, 26, INK.text, { face: SANS });
    label('Skim the edges to chain charge cells.', 130, 553, 23, INK.gold, { face: SANS });
    banner('CLICK OR PRESS ENTER TO LAUNCH', 130, 585, 392, INK.cyan);
  }

  function gameOver(run) {
    panel(211, 239, 578, 377, INK.hot);
    label('GAME OVER', 244, 314, 67, INK.text, { face: SANS, weight: 950 });
    label('FINAL SCORE', 248, 363, 19, INK.light);
    label(digits(run.score, 7), 243, 433, 70);
    line([[248, 451], [751, 451]], INK.edge);
    label(run.damage.reason.toUpperCase(), 248, 482, 17, INK.light);
    label('CELLS ' + digits(run.cells) + '    PEAK ×' + Math.max(1, run.peak) +
      '    GAPS ' + digits(run.threads), 248, 513, 18, INK.soft);
    banner('CLICK OR PRESS R TO RESTART', 248, 549, 502, INK.cyan);
  }

  function footer(muted) {
    line([[38, 743], [1242, 743]], INK.edge);
    label('STEER', 38, 776, 15, INK.cyan);
    label('WASD / ARROWS / POINTER', 108, 776, 15, INK.text);
    label('P  PAUSE', 509, 776, 15, INK.soft);
    label('R  RESTART', 634, 776, 15, INK.soft);
    label('M  SOUND ' + (muted ? 'OFF' : 'ON'), 1241, 776, 15, INK.soft, { align: 'right' });
  }

  function draw(run, screen, best, muted) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    fill(0, 0, canvas.width, canvas.height, INK.shell);
    g.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    header(run, best);
    drawArena(run);
    sidebar(run);
    footer(muted);
    if (screen === 'title') title();
    else if (screen === 'over') gameOver(run);
    else if (screen === 'paused') {
      panel(322, 332, 356, 160, INK.cyan);
      label('PAUSED', 500, 396, 49, INK.text, { align: 'center', face: SANS, weight: 900 });
      banner('CLICK OR PRESS P', 345, 423, 310, INK.cyan);
    } else if (run.damage && run.time - run.damage.at <= 1.9) {
      banner(run.damage.reason.toUpperCase(), 221, 156, 558, INK.hot);
    } else if (run.waveFlash > run.time) {
      banner('WAVE ' + digits(run.wave) + '  /  ' + MODES[(run.wave - 1) % MODES.length].toUpperCase(),
        295, 156, 410, run.wave % 5 === 0 ? INK.light : INK.cyan);
    }
  }

  function resize() {
    view.ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * view.ratio);
    canvas.height = Math.round(canvas.clientHeight * view.ratio);
    view.scale = Math.min(canvas.width / FRAME.w, canvas.height / FRAME.h);
    view.x = (canvas.width - view.scale * FRAME.w) / 2;
    view.y = (canvas.height - view.scale * FRAME.h) / 2;
  }

  function toFrame(x, y) {
    return { x: (x * view.ratio - view.x) / view.scale, y: (y * view.ratio - view.y) / view.scale };
  }

  resize();
  return { draw, resize, toFrame };
}
