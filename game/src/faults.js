import { FIELD, FAULT_HALF, clamp } from './config.js';

export function makeFault(axis, direction, gapRatio, wave, id, delay = 0) {
  const across = axis === 'x' ? FIELD.h : FIELD.w;
  const length = axis === 'x' ? FIELD.w : FIELD.h;
  const speed = Math.min(430, (axis === 'x' ? 226 : 176) + (wave - 1) * 18);
  const halfGap = Math.max(51, 96 - (wave - 1) * 6);
  return {
    axis, direction, id, speed, halfGap,
    gap: clamp(across * gapRatio, halfGap + 28, across - halfGap - 28),
    lead: 0.83 + delay, age: 0,
    position: direction > 0 ? -FAULT_HALF : length + FAULT_HALF,
    length, across, passed: false, insideGap: false, touchedFault: false,
    cell: id % 2 === 0 ? -1 : 1, collected: false,
  };
}

export function releaseFaults(run, random) {
  const { wave, serial } = run;
  const ratio = 0.24 + random() * 0.52;
  const direction = serial % 4 < 2 ? 1 : -1;
  const cross = wave % 5 === 0 || (wave >= 3 && serial % 3 === 0);
  const axis = wave === 1 || serial % 2 === 0 ? 'x' : 'y';
  run.faults.push(makeFault(axis, direction, ratio, wave, serial));
  if (cross) {
    run.faults.push(makeFault(axis === 'x' ? 'y' : 'x', -direction, 0.75 - ratio * 0.5,
      wave, serial + 1, 0.30));
  }
  run.serial += cross ? 2 : 1;
  run.nextFault += Math.max(0.93, 2.10 - (wave - 1) * 0.14);
}

export function faultCell(fault) {
  return fault.gap + fault.cell * (fault.halfGap - 24);
}

export function faultName(fault) {
  if (fault.axis === 'x') return fault.direction > 0 ? 'West fault' : 'East fault';
  return fault.direction > 0 ? 'North fault' : 'South fault';
}
