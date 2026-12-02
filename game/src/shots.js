import { FIELD, SHIP, STEP, clamp } from './config.js';
import { faultCell } from './faults.js';
import { createRun, tick } from './world.js';

function pilot(run, reckless) {
  const { ship } = run;
  if (reckless) return [-1, -1];
  const target = { x: FIELD.w * 0.51, y: FIELD.h * 0.54 };
  const ordered = run.faults.map(fault => {
    const axisPosition = ship[fault.axis];
    const distance = (axisPosition - fault.position) * fault.direction;
    return { fault, eta: Math.max(0, fault.lead - fault.age) + distance / fault.speed, distance };
  }).filter(item => !item.fault.passed && item.distance >= -26)
    .sort((a, b) => a.eta - b.eta);
  const locked = new Set();
  for (const { fault, eta } of ordered) {
    const across = fault.axis === 'x' ? 'y' : 'x';
    if (locked.has(across)) continue;
    const gap = fault.collected ? clamp(ship[across], fault.gap - fault.halfGap + 27,
      fault.gap + fault.halfGap - 27) : faultCell(fault);
    target[across] = gap;
    locked.add(across);
    if (eta > 0.75) continue;
    // Hold the sweep axis steady while the hull passes through the opening.
    if (!locked.has(fault.axis)) target[fault.axis] = ship[fault.axis];
  }
  return [(target.x - ship.x) / (SHIP.speed * STEP), (target.y - ship.y) / (SHIP.speed * STEP)];
}

export function stageScene(name, seed, time) {
  const run = createRun(seed);
  const goal = name === 'end' ? 160 : name === 'play' ? (time ?? 48) : 2.35;
  for (let frame = 0; frame < Math.round(goal / STEP) && run.lives; frame++) {
    tick(run, STEP, ...pilot(run, name === 'end' && run.time > 17));
  }
  return { run, screen: name === 'start' ? 'title' : run.lives ? 'play' : 'over' };
}
