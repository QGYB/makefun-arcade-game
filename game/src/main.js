import { STEP } from './config.js';
import { createRun, tick } from './world.js';
import { bindControls } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageScene } from './shots.js';

const params = new URLSearchParams(location.search);
const seedOption = params.get('seed');
const seed = seedOption === null || !Number.isFinite(Number(seedOption))
  ? Math.floor(Math.random() * 4294967296) : Number(seedOption);
const canvas = document.querySelector('#console');
const status = document.querySelector('#dispatch');
const renderer = createRenderer(canvas);

function describe(run, screen) {
  if (screen === 'over') {
    return 'Game over. Final score ' + run.score + '. ' + run.damage.reason +
      '. Wave ' + run.wave + '. Lives 0.';
  }
  const state = {
    title: 'Ready. Click or press Enter to launch.',
    play: 'Playing.',
    paused: 'Paused.',
  };
  return state[screen] + ' Score ' + run.score + '. Wave ' + run.wave + '. Lives ' + run.lives + '.';
}

function showReplay(name) {
  const rawTime = params.get('time');
  const time = rawTime === null ? undefined : Math.min(140, Math.max(0, Number(rawTime) || 0));
  const { run, screen } = stageScene(name, seedOption === null ? 57 : seed, time);
  function paint() {
    renderer.draw(run, screen, run.score, true);
  }
  window.addEventListener('resize', () => {
    renderer.resize();
    paint();
  });
  status.textContent = describe(run, screen);
  paint();
  requestAnimationFrame(() => {
    paint();
    window.__shotReady = true;
    document.documentElement.dataset.shotReady = 'true';
  });
}

function highScore(value) {
  try {
    if (value !== undefined) localStorage.setItem('fault-courier-best', String(value));
    return Number(localStorage.getItem('fault-courier-best')) || 0;
  } catch {
    return 0;
  }
}

function playArcade() {
  const audio = createAudio();
  let { run } = stageScene('start', seed);
  let best = highScore();
  let screen = 'title';
  let last = performance.now();
  let carry = 0;

  function paint() {
    renderer.draw(run, screen, best, audio.muted);
  }

  function change(next) {
    screen = next;
    status.textContent = describe(run, screen);
    carry = 0;
    last = performance.now();
    paint();
  }

  function start() {
    run = createRun(seed);
    input.clear();
    change('play');
    audio.play('wave');
  }

  function act(action) {
    audio.unlock();
    if (action === 'mute') {
      audio.toggle();
      paint();
    } else if (action === 'restart') {
      start();
    } else if (action === 'pause' && screen === 'play') {
      change('paused');
    } else if (screen === 'paused' && (action === 'confirm' || action === 'pause')) {
      change('play');
    } else if (action === 'confirm' && (screen === 'title' || screen === 'over')) {
      start();
    }
  }

  const input = bindControls(canvas, renderer.toFrame, act);
  function frame(now) {
    requestAnimationFrame(frame);
    if (screen !== 'play') return;
    carry += Math.max(0, Math.min(0.06, (now - last) / 1000));
    last = now;
    while (carry >= STEP) {
      tick(run, STEP, ...input.direction(run.ship, STEP));
      carry -= STEP;
      for (const event of run.events) {
        audio.play(event, run.chain);
        if (event === 'hit' && run.lives) {
          status.textContent = run.damage.reason + '. Lives ' + run.lives + '.';
        }
      }
      if (run.score > best) best = run.score;
      if (!run.lives) {
        highScore(best);
        change('over');
        return;
      }
    }
    paint();
  }

  window.addEventListener('resize', () => {
    renderer.resize();
    paint();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') change('paused');
  });
  change('title');
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (['start', 'play', 'end'].includes(shot)) showReplay(shot);
else playArcade();
