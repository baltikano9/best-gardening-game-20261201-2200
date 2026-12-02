// main.js - the loop and the state machine: title -> play <-> paused -> summary -> play ... -> win / lose.
// A fixed 60 Hz timestep drives the game; rendering happens once per animation frame.
import { DAY_SECONDS, H, LAST_DAY, W } from './config.js';
import { createState, resetState } from './state.js';
import { endDay, seasonOf, startDay } from './garden.js';
import { reachedGoal } from './economy.js';
import { clickGarden, plant, toolKey, updatePlayer } from './player.js';
import { clearFx, coinBurst, drawFx, drawToasts, leaves, sparkle, toast, updateFx } from './fx.js';
import { sfx, setMuted, unlock } from './audio.js';
import { drawWorld } from './scenery.js';
import { drawButterflies, drawClouds, drawFireflies, drawRain, drawTint, updateAmbient } from './ambient.js';
import { drawHud, drawOverlay, hudHit } from './hud.js';
import { drawCursorCan } from './can.js';
import { installDebug } from './debug.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const state = createState();
installDebug(state, window.location.search);

function fit() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * s)}px`;
  canvas.style.height = `${Math.floor(H * s)}px`;
}
window.addEventListener('resize', fit);
fit();

// ---------------------------------------------------------------- state transitions

function startGame() {
  state.mode = 'play';
  toast('Pick a bed, press 1-4 to plant, then water it');
}

function restart() {
  resetState(state);
  clearFx();
  toast('A fresh season - good luck!');
}

function toggleMute() {
  state.muted = !state.muted;
  setMuted(state.muted);
  toast(state.muted ? 'Sound off' : 'Sound on');
}

function togglePause() {
  if (state.mode === 'play') state.mode = 'paused';
  else if (state.mode === 'paused') state.mode = 'play';
}

function finishDay() {
  if (state.mode !== 'play') return;
  const s = endDay(state);
  state.summary = s;
  for (const i of s.grewBeds) {
    const bed = state.beds[i];
    leaves(bed.cx, bed.y + 90, 5);
    sparkle(bed.cx, bed.y + 80, 4, '#d6f5b0');
  }
  sfx.dayEnd();
  if (state.day >= LAST_DAY) {
    state.mode = reachedGoal(state) ? 'win' : 'lose';
    if (state.mode === 'win') sfx.win();
    else sfx.lose();
    return;
  }
  state.mode = 'summary';
  state.fade = 0;
}

function nextDay() {
  if (state.mode !== 'summary') return;
  const before = seasonOf(state.day).id;
  state.day++;
  startDay(state);
  state.mode = 'play';
  state.fade = 0;
  const now = seasonOf(state.day);
  if (now.id !== before) toast(`${now.name} begins: ${now.favour}`, '#3d7a3a');
  else if (state.raining) toast('It is raining - the beds water themselves', '#2f78a8');
}

function win() {
  state.mode = 'win';
  sfx.win();
  for (let i = 0; i < 4; i++) coinBurst(300 + Math.random() * 700, 200, 14);
}

// ---------------------------------------------------------------- input

function setMouse(e) {
  const r = canvas.getBoundingClientRect();
  state.mouse.x = ((e.clientX - r.left) * W) / r.width;
  state.mouse.y = ((e.clientY - r.top) * H) / r.height;
}

canvas.addEventListener('mousemove', setMouse);
canvas.addEventListener('mousedown', (e) => {
  unlock();
  setMouse(e);
  state.mouse.down = true;
  const { x, y } = state.mouse;
  if (state.mode === 'title') return startGame();
  if (state.mode === 'summary') return nextDay();
  if (state.mode === 'paused') return togglePause();
  if (state.mode !== 'play') return;
  const hit = hudHit(x, y);
  if (hit) {
    if (hit.kind === 'endday') finishDay();
    else if (hit.kind === 'mute') toggleMute();
    else if (hit.kind === 'pause') togglePause();
    else if (hit.kind === 'seed') plant(state, hit.type);
    return;
  }
  clickGarden(state, x, y);
});
window.addEventListener('mouseup', () => {
  state.mouse.down = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  unlock();
  const k = e.key;
  const lk = k.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(lk)) e.preventDefault();
  if (e.repeat && lk !== ' ') return;
  if (lk === 'm') return toggleMute();
  if (lk === 'r') return state.mode === 'title' ? startGame() : restart();
  switch (state.mode) {
    case 'title':
      if (lk === 'enter' || lk === ' ') startGame();
      break;
    case 'play':
      if (lk === 'p' || lk === 'escape') togglePause();
      else if (lk === 'n') finishDay();
      else toolKey(state, k);
      break;
    case 'paused':
      if (lk === 'p' || lk === 'escape' || lk === 'enter') togglePause();
      break;
    case 'summary':
      if (lk === 'n' || lk === 'enter' || lk === ' ') nextDay();
      break;
    case 'win':
    case 'lose':
      if (lk === 'enter') restart();
      break;
    default:
      break;
  }
});

window.addEventListener('blur', () => {
  state.mouse.down = false;
});

// ---------------------------------------------------------------- loop

let fireworkT = 0;

function update(dt) {
  state.t += dt;
  updateAmbient(dt);
  updateFx(dt);
  canvas.style.cursor = state.mode === 'play' ? 'none' : 'default';
  if (state.mode === 'play') {
    state.clock = Math.min(DAY_SECONDS, state.clock + dt);
    updatePlayer(state, dt);
    if (reachedGoal(state)) win();
  } else if (state.mode === 'summary') {
    state.fade = Math.min(1, state.fade + dt * 1.5);
  } else if (state.mode === 'win') {
    fireworkT -= dt;
    if (fireworkT <= 0) {
      fireworkT = 0.35;
      const cols = ['#ffd24a', '#ff7a5a', '#8ccf6a', '#7cc4ff', '#ff9ad0'];
      sparkle(160 + Math.random() * 960, 120 + Math.random() * 200, 18, cols[Math.floor(Math.random() * cols.length)]);
    }
  }
}

function render() {
  const t = state.t;
  ctx.clearRect(0, 0, W, H);
  drawWorld(ctx, state, t);
  drawButterflies(ctx, state, t);
  drawClouds(ctx, state);
  drawRain(ctx, state);
  drawTint(ctx, state);
  drawFireflies(ctx, state, t);
  drawFx(ctx);
  drawHud(ctx, state, t);
  drawToasts(ctx);
  if (state.mode === 'play') drawCursorCan(ctx, state);
  drawOverlay(ctx, state, t);
  if (state.mode === 'win') drawFx(ctx);
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
function frame(now) {
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  let n = 0;
  while (acc >= STEP && n < 5) {
    update(STEP);
    acc -= STEP;
    n++;
  }
  if (n === 5) acc = 0;
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
