export const FRAME = { w: 1280, h: 800 };
export const FIELD = { x: 38, y: 138, w: 924, h: 584 };
export const SHIP = { radius: 11, speed: 430, shields: 3 };
export const STEP = 1 / 120;
export const WAVE_TIME = 10;
export const CHAIN_TIME = 5.5;
export const FAULT_HALF = 11;
export const MODES = ['First tremor', 'Cross current', 'Reverse slip', 'Split plate', 'Major rupture'];

export const INK = {
  shell: '#101a19', field: '#101f20', panel: '#182826', edge: '#3f5550',
  text: '#f0edcf', soft: '#a9bcb0', faded: '#6f9188',
  cyan: '#87ffe0', teal: '#43c9ab', hot: '#ff704b', light: '#ffc67d', gold: '#ffe36a',
};

export const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
export const digits = (value, count = 2) => String(value).padStart(count, '0');

export function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
