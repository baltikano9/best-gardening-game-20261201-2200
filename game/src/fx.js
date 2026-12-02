// fx.js - particles, floating numbers and toast messages: the instant feedback layer.
import { FONT, PAL } from './config.js';

const parts = [];
const floats = [];
const toasts = [];

export function clearFx() {
  parts.length = 0;
  floats.length = 0;
  toasts.length = 0;
}

export function emit(p) {
  if (parts.length > 700) parts.shift();
  const q = Object.assign({ vx: 0, vy: 0, g: 0, size: 3, color: '#fff', shape: 'dot', rot: 0, vr: 0, life: 0.6 }, p);
  q.max = q.life;
  parts.push(q);
}

const rnd = (a, b) => a + Math.random() * (b - a);

export function puff(x, y, color = '#8a5a35', n = 10) {
  for (let i = 0; i < n; i++) emit({ x: x + rnd(-14, 14), y, vx: rnd(-50, 50), vy: rnd(-90, -20), g: 260, life: rnd(0.4, 0.7), size: rnd(2, 4.5), color });
}

export function leaves(x, y, n = 8) {
  for (let i = 0; i < n; i++) emit({ x: x + rnd(-20, 20), y: y + rnd(-10, 10), vx: rnd(-60, 60), vy: rnd(-110, -30), g: 160, life: rnd(0.6, 1), size: rnd(3, 5), color: Math.random() < 0.5 ? PAL.leaf : PAL.leafLight, shape: 'leaf', rot: rnd(0, 6), vr: rnd(-6, 6) });
}

export function sparkle(x, y, n = 10, color = PAL.gold) {
  for (let i = 0; i < n; i++) emit({ x: x + rnd(-24, 24), y: y + rnd(-24, 24), vx: rnd(-40, 40), vy: rnd(-70, -10), g: 40, life: rnd(0.6, 1.2), size: rnd(3, 6), color, shape: 'star', rot: rnd(0, 3), vr: rnd(-4, 4) });
}

export function droplets(x, y, n = 3) {
  for (let i = 0; i < n; i++) emit({ x: x + rnd(-6, 6), y: y + rnd(-2, 4), vx: rnd(-26, 8), vy: rnd(20, 70), g: 620, life: rnd(0.35, 0.6), size: rnd(2.4, 4), color: Math.random() < 0.5 ? PAL.water : '#a9dcf5', shape: 'drop' });
}

export function splash(x, y, n = 12) {
  for (let i = 0; i < n; i++) emit({ x, y, vx: rnd(-90, 90), vy: rnd(-160, -40), g: 520, life: rnd(0.4, 0.7), size: rnd(2.5, 4.5), color: Math.random() < 0.5 ? PAL.water : '#d4effc', shape: 'drop' });
}

export function coinBurst(x, y, n = 8) {
  for (let i = 0; i < n; i++) emit({ x, y, vx: rnd(-110, 110), vy: rnd(-230, -90), g: 560, life: rnd(0.6, 0.9), size: rnd(4, 6), color: PAL.coin, shape: 'coin' });
}

export function floatText(x, y, text, color = PAL.coinDark, size = 22) {
  floats.push({ x, y, text, color, size, life: 1.3, max: 1.3 });
}

export function toast(text, color = PAL.ink) {
  if (toasts.some((t) => t.text === text)) return;
  if (toasts.length > 2) toasts.shift();
  toasts.push({ text, color, life: 2.6, max: 2.6 });
}

export function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life -= dt;
    if (p.life <= 0) {
      parts.splice(i, 1);
      continue;
    }
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.life -= dt;
    f.y -= 38 * dt;
    if (f.life <= 0) floats.splice(i, 1);
  }
  for (let i = toasts.length - 1; i >= 0; i--) {
    toasts[i].life -= dt;
    if (toasts[i].life <= 0) toasts.splice(i, 1);
  }
}

export function drawFx(ctx) {
  for (const p of parts) {
    const a = Math.max(0, Math.min(1, (p.life / p.max) * 1.6));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    if (p.shape === 'drop') {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'leaf') {
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'star') {
      ctx.rotate(p.rot);
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const r = k % 2 === 0 ? p.size * 1.5 : p.size * 0.45;
        const ang = (k / 8) * Math.PI * 2;
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'coin') {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.coinDark;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, (f.life / f.max) * 2);
    ctx.font = `bold ${f.size}px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = PAL.cream;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// Toast pills sit just under the calendar, above the beds.
export function drawToasts(ctx) {
  let y = 102;
  ctx.textAlign = 'center';
  ctx.font = `bold 15px ${FONT}`;
  for (const t of toasts) {
    const a = Math.min(1, t.life * 3, (t.max - t.life) * 6 + 0.2);
    const w = ctx.measureText(t.text).width + 30;
    ctx.globalAlpha = a;
    ctx.fillStyle = PAL.cream;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(640 - w / 2, y - 16, w, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, 640, y + 3);
    y += 32;
  }
  ctx.globalAlpha = 1;
}
