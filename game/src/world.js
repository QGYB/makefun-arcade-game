import { FIELD, SHIP, WAVE_TIME, CHAIN_TIME, FAULT_HALF, clamp, seeded } from './config.js';
import { releaseFaults, faultCell, faultName } from './faults.js';

export function createRun(seed) {
  return {
    random: seeded(seed), time: 0, wave: 1, waveFlash: 0, score: 0,
    lives: SHIP.shields, chain: 0, chainTime: 0, peak: 0, cells: 0, threads: 0,
    faults: [], serial: 0, nextFault: 0.42,
    effects: [], trail: [], trailTime: 0, events: [],
    ship: { x: FIELD.w / 2, y: FIELD.h / 2, angle: 0, grace: 0 },
    damage: null,
  };
}

export function steer(ship, x, y, dt) {
  const magnitude = Math.hypot(x, y);
  if (magnitude < 0.001) return;
  const step = SHIP.speed * dt / Math.max(1, magnitude);
  ship.x = clamp(ship.x + x * step, SHIP.radius + 4, FIELD.w - SHIP.radius - 4);
  ship.y = clamp(ship.y + y * step, SHIP.radius + 4, FIELD.h - SHIP.radius - 4);
  ship.angle = Math.atan2(y, x);
}

function award(run, type, points, x, y) {
  run.score += points;
  run.effects.push({ type, points, x, y, at: run.time, id: run.serial });
  run.events.push(type);
}

function strike(run, fault) {
  const { ship } = run;
  run.lives--;
  run.chain = 0;
  run.chainTime = 0;
  ship.grace = 1.35;
  fault.passed = true;
  run.damage = {
    reason: faultName(fault) + ' closed on the hull',
    x: ship.x, y: ship.y, at: run.time,
  };
  run.effects.push({ ...run.damage, type: 'hit', id: run.serial });
  run.events.push('hit');
}

function advanceFault(run, fault, dt) {
  fault.age += dt;
  if (fault.age < fault.lead) return;
  fault.position += fault.direction * fault.speed * Math.min(dt, fault.age - fault.lead);
  const { ship } = run;
  const along = fault.axis === 'x' ? ship.x : ship.y;
  const across = fault.axis === 'x' ? ship.y : ship.x;
  const normal = along - fault.position;
  const edge = Math.abs(across - fault.gap);
  const overlap = fault.halfGap - edge < SHIP.radius;
  if (Math.abs(normal) < FAULT_HALF + SHIP.radius) {
    if (overlap) {
      fault.touchedFault = true;
      if (ship.grace <= 0) strike(run, fault);
    } else {
      fault.insideGap = true;
    }
  }
  if (fault.passed) return;
  if (!fault.collected && !overlap && Math.hypot(normal, across - faultCell(fault)) < 20) {
    fault.collected = true;
    run.chain = Math.min(5, run.chain + 1);
    run.chainTime = CHAIN_TIME;
    run.peak = Math.max(run.peak, run.chain);
    run.cells++;
    award(run, 'cell', 125 * run.chain, ship.x, ship.y - 24);
  }
  if (normal * fault.direction < -FAULT_HALF - SHIP.radius) {
    fault.passed = true;
    if (fault.insideGap && !fault.touchedFault) {
      run.threads++;
      award(run, 'thread', 60, ship.x, ship.y + 28);
    }
  }
}

export function tick(run, dt, x, y) {
  run.events.length = 0;
  if (run.lives === 0) return;
  run.time += dt;
  const wave = 1 + Math.floor(run.time / WAVE_TIME);
  if (wave !== run.wave) {
    run.wave = wave;
    run.waveFlash = run.time + 1.8;
    run.events.push('wave');
  }
  run.chainTime = Math.max(0, run.chainTime - dt);
  if (!run.chainTime) run.chain = 0;
  run.ship.grace = Math.max(0, run.ship.grace - dt);
  steer(run.ship, x, y, dt);
  if (run.time >= run.trailTime) {
    run.trailTime += 0.023;
    run.trail.push({ x: run.ship.x, y: run.ship.y, at: run.time });
    if (run.trail.length > 19) run.trail.shift();
  }
  if (run.time >= run.nextFault) releaseFaults(run, run.random);
  for (const fault of run.faults) {
    advanceFault(run, fault, dt);
    if (!run.lives) break;
  }
  run.faults = run.faults.filter(fault => fault.position >= -25 && fault.position <= fault.length + 25);
  run.effects = run.effects.filter(effect => run.time - effect.at < 1.05);
}
