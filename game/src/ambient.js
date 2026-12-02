// ambient.js - the living background: drifting clouds, butterflies by day, fireflies at dusk,
// rain streaks, and the time-of-day tint.
import { DAY_SECONDS, GARDEN, H, W } from './config.js';

const clouds = [];
for (let i = 0; i < 6; i++) clouds.push({ x: Math.random() * W, y: 12 + Math.random() * 70, s: 0.7 + Math.random() * 0.8, v: 6 + Math.random() * 10 });

const butterflies = [];
const BCOL = [['#ff9ad0', '#ffd6ec'], ['#ffd24a', '#fff0a8'], ['#8fc4ff', '#d4e8ff'], ['#ffa05a', '#ffd7b0'], ['#c6a0ff', '#e8dcff']];
for (let i = 0; i < 5; i++) butterflies.push({ cx: 300 + Math.random() * 700, cy: 200 + Math.random() * 250, ph: Math.random() * 10, r: 60 + Math.random() * 120, sp: 0.2 + Math.random() * 0.25, col: BCOL[i] });

const fireflies = [];
for (let i = 0; i < 18; i++) fireflies.push({ cx: 80 + Math.random() * 1120, cy: 160 + Math.random() * 360, ph: Math.random() * 20, r: 20 + Math.random() * 40 });

const drops = [];
for (let i = 0; i < 170; i++) drops.push({ x: Math.random() * W, y: Math.random() * H, v: 700 + Math.random() * 400, l: 12 + Math.random() * 14 });

export function updateAmbient(dt) {
  for (const c of clouds) {
    c.x += c.v * dt;
    if (c.x > W + 140) c.x = -160;
  }
  for (const d of drops) {
    d.y += d.v * dt;
    d.x -= d.v * 0.18 * dt;
    if (d.y > H) {
      d.y = -20;
      d.x = Math.random() * (W + 200);
    }
  }
}

export function phaseOf(state) {
  return Math.min(1, state.clock / DAY_SECONDS);
}

function cloudShape(ctx, x, y, s, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
  ctx.arc(x + 26 * s, y - 10 * s, 28 * s, 0, Math.PI * 2);
  ctx.arc(x + 58 * s, y - 2 * s, 24 * s, 0, Math.PI * 2);
  ctx.arc(x + 30 * s, y + 8 * s, 24 * s, 0, Math.PI * 2);
  ctx.fill();
}

// clouds in the sky band, and their soft shadows sliding over the garden
export function drawClouds(ctx, state) {
  const grey = state.raining;
  for (const c of clouds) {
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.translate(0, 0);
    cloudShape(ctx, c.x, GARDEN.y + 120 + (c.y * 4) % 300, c.s * 1.8, '#000');
    ctx.restore();
  }
  for (const c of clouds) cloudShape(ctx, c.x, c.y + 16, c.s, grey ? '#aab4c0' : 'rgba(255,255,255,0.92)');
}

export function drawButterflies(ctx, state, t) {
  if (state.raining || phaseOf(state) > 0.82) return;
  for (const b of butterflies) {
    const a = t * b.sp + b.ph;
    const x = b.cx + Math.cos(a) * b.r + Math.sin(a * 2.3) * 20;
    const y = b.cy + Math.sin(a * 1.4) * b.r * 0.4 + Math.cos(a * 3.1) * 10;
    const flap = Math.abs(Math.sin(t * 14 + b.ph));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.cos(a) * 0.3);
    ctx.fillStyle = b.col[0];
    ctx.strokeStyle = 'rgba(60,30,40,0.6)';
    ctx.lineWidth = 1;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 4 * flap, -3, 6 * flap + 1, 8, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = b.col[1];
      ctx.beginPath();
      ctx.ellipse(s * 3 * flap, 4, 4 * flap + 1, 5, -s * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.col[0];
    }
    ctx.fillStyle = '#3a2616';
    ctx.fillRect(-1, -7, 2, 13);
    ctx.restore();
  }
}

export function drawFireflies(ctx, state, t) {
  const ph = phaseOf(state);
  const a = state.mode === 'summary' ? 1 : Math.max(0, (ph - 0.7) / 0.3);
  if (a <= 0 || state.raining) return;
  for (const f of fireflies) {
    const x = f.cx + Math.cos(t * 0.4 + f.ph) * f.r + Math.sin(t * 0.9 + f.ph * 2) * 10;
    const y = f.cy + Math.sin(t * 0.5 + f.ph) * f.r * 0.6;
    const blink = 0.5 + 0.5 * Math.sin(t * 2.2 + f.ph * 3);
    const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
    g.addColorStop(0, `rgba(255,248,150,${0.95 * a * blink})`);
    g.addColorStop(1, 'rgba(255,240,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 14, y - 14, 28, 28);
  }
}

export function drawRain(ctx, state) {
  if (!state.raining) return;
  ctx.fillStyle = 'rgba(70,95,125,0.16)';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(190,225,250,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const d of drops) {
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.l * 0.18, d.y + d.l);
  }
  ctx.stroke();
}

// morning warmth, golden afternoon, blue dusk (and full night while the day summary shows)
export function drawTint(ctx, state) {
  const ph = state.mode === 'summary' || state.mode === 'win' || state.mode === 'lose' ? 1 : phaseOf(state);
  const morning = Math.max(0, 1 - ph / 0.22) * 0.16;
  if (morning > 0) {
    ctx.fillStyle = `rgba(255,214,150,${morning})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (ph > 0.55) {
    ctx.fillStyle = `rgba(255,140,60,${Math.min(1, (ph - 0.55) / 0.3) * 0.13})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (ph > 0.8) {
    const night = state.mode === 'summary' ? 0.5 * Math.min(1, state.fade) : ((ph - 0.8) / 0.2) * 0.3;
    ctx.fillStyle = `rgba(28,30,92,${night})`;
    ctx.fillRect(0, 0, W, H);
  }
}
