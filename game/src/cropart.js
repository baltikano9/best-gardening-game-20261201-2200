// cropart.js - code-drawn plants: every crop looks different at all five growth stages.
// drawCrop(ctx, crop, stage, progress, baseX, baseY, t) draws a cluster rooted at (baseX, baseY).
import { PAL } from './config.js';
import { stageOf, progress } from './crops.js';

const LEAF_EDGE = 'rgba(38,70,30,0.65)';

function leaf(ctx, x, y, ang, len, wid, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.fill();
  ctx.strokeStyle = LEAF_EDGE;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.1, 0);
  ctx.lineTo(len * 0.85, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.stroke();
  ctx.restore();
}

function disc(ctx, x, y, r, fill, edge) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

function flower(ctx, x, y, r, petal, centre) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    disc(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, petal, 'rgba(90,70,40,0.35)');
  }
  disc(ctx, x, y, r * 0.55, centre);
}

function seedMound(ctx, x, y, golden) {
  ctx.fillStyle = '#86593a';
  ctx.beginPath();
  ctx.ellipse(x, y, 17, 7, 0, Math.PI, 0);
  ctx.ellipse(x, y, 17, 4, 0, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,20,8,0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = golden ? PAL.gold : '#f1dca0';
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 3.6, 2.4, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// ---- radish: a fan of leaves; the red shoulder pushes out of the soil when ripe ----
function radish(ctx, x, y, stage, k, t, gold, ph) {
  if (stage === 0) return seedMound(ctx, x, y, gold);
  const sway = Math.sin(t * 1.7 + ph) * 0.05;
  const n = [0, 2, 4, 5, 6][stage];
  const len = 12 + 24 * k;
  const g1 = gold ? '#c9c43c' : '#4f9c43';
  const g2 = gold ? '#ebe064' : '#78bf58';
  for (let i = 0; i < n; i++) {
    const spread = n > 1 ? (i - (n - 1) / 2) * (1.9 / (n - 1)) : 0;
    leaf(ctx, x, y - 3, -Math.PI / 2 + spread + sway, len * (i % 2 ? 0.85 : 1), 4 + 6 * k, i % 2 ? g1 : g2);
  }
  if (stage >= 3) {
    for (let s = -1; s <= 1; s += 2) {
      ctx.strokeStyle = '#6aa84f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - 6);
      ctx.quadraticCurveTo(x + s * 4, y - len - 2, x + s * 9 + sway * 40, y - len - 10);
      ctx.stroke();
      flower(ctx, x + s * 9 + sway * 40, y - len - 10, 2.6, '#ffffff', '#f4d24a');
    }
  }
  if (stage >= 3) {
    const r = stage === 4 ? 10 : 5;
    ctx.fillStyle = gold ? PAL.gold : PAL.radish;
    ctx.beginPath();
    ctx.ellipse(x, y - 1, r, r * 0.85, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,20,30,0.55)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (stage === 4) {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(x - 3.5, y - 6, 2.6, 1.6, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- tomato: a vine tied to a stake; yellow flowers, green fruit, then red tomatoes ----
function tomato(ctx, x, y, stage, k, t, gold, ph) {
  if (stage === 0) return seedMound(ctx, x, y, gold);
  const h = [0, 18, 46, 68, 80][stage];
  const sway = Math.sin(t * 1.3 + ph) * 2.2;
  if (stage >= 2) {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x + 7, y + 2);
    ctx.lineTo(x + 7, y - h - 10);
    ctx.stroke();
  }
  ctx.strokeStyle = gold ? '#b4b13a' : '#4b9040';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 4, y - h * 0.5, x + sway, y - h);
  ctx.stroke();
  const m = [0, 2, 4, 6, 6][stage];
  for (let j = 0; j < m; j++) {
    const f = (j + 1) / (m + 1);
    const side = j % 2 ? 1 : -1;
    const lx = x + sway * f * 0.8 - 2 * f;
    const ly = y - h * f;
    leaf(ctx, lx, ly, side > 0 ? -0.5 : Math.PI + 0.5, 11 + 12 * k * (1.1 - f * 0.4), 5 + 3 * k, gold ? '#c4c240' : j % 2 ? '#4f9c43' : '#6bb350');
  }
  if (stage === 3) {
    flower(ctx, x + sway - 2, y - h - 2, 3.2, '#ffe14a', '#f0a020');
    disc(ctx, x + 10, y - h * 0.55, 5, '#8bbf4a', 'rgba(40,70,20,0.6)');
    disc(ctx, x - 11, y - h * 0.38, 4.5, '#9cc956', 'rgba(40,70,20,0.6)');
    flower(ctx, x - 9, y - h * 0.75, 2.8, '#ffe14a', '#f0a020');
  }
  if (stage === 4) {
    const red = gold ? PAL.gold : PAL.tomato;
    const spots = [
      [x + 12, y - h * 0.62, 9],
      [x - 13, y - h * 0.42, 9.5],
      [x + 11, y - h * 0.3, 8],
      [x - 8, y - h * 0.82, 7],
    ];
    for (const [fx, fy, r] of spots) {
      disc(ctx, fx, fy, r, red, 'rgba(90,15,10,0.65)');
      disc(ctx, fx - r * 0.35, fy - r * 0.35, r * 0.28, 'rgba(255,255,255,0.55)');
      ctx.fillStyle = '#3f8a3a';
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * r * 0.35, fy - r * 0.75 + Math.sin(a) * 2, r * 0.38, 1.7, a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

// ---- pumpkin: sprawling vines and round lobed leaves, then a big ribbed orange gourd ----
function bigLeaf(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = LEAF_EDGE;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.42, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.72, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.6);
    ctx.stroke();
  }
}

function pumpkin(ctx, x, y, stage, k, t, gold) {
  if (stage === 0) return seedMound(ctx, x, y, gold);
  const sway = Math.sin(t * 1.2) * 1.5;
  const reach = [0, 18, 46, 74, 80][stage];
  const g1 = gold ? '#c9c43c' : '#3f8f3d';
  const g2 = gold ? '#e2d65a' : '#5fae4b';
  // vines first
  ctx.strokeStyle = '#4f8f3a';
  ctx.lineWidth = 2.6;
  for (let s = -1; s <= 1; s += 2) {
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.bezierCurveTo(x + s * reach * 0.4, y + 6, x + s * reach * 0.7, y - 10, x + s * reach, y - 4 + sway * s);
    ctx.stroke();
    if (stage >= 2) {
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x + s * reach, y - 8, 4, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.lineWidth = 2.6;
    }
  }
  // leaves
  const leaves = [[0, -12, 8], [-1, -6, 7], [1, -6, 7], [-2, -14, 8], [2, -14, 8]];
  const nLeaf = [0, 2, 3, 5, 5][stage];
  for (let i = 0; i < nLeaf; i++) {
    const [lx, ly, lr] = leaves[i];
    const R = (lr + 7 * k) * (stage === 1 ? 0.8 : 1.15);
    bigLeaf(ctx, x + lx * (14 + reach * 0.22), y + ly * 1.4 - 4, R, i % 2 ? g1 : g2);
  }
  if (stage === 3) {
    // trumpet flower and a small green pumpkin
    ctx.fillStyle = '#ffc93c';
    ctx.strokeStyle = 'rgba(120,70,10,0.7)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + 24, y - 38);
    ctx.lineTo(x + 14, y - 58);
    ctx.lineTo(x + 22, y - 52);
    ctx.lineTo(x + 28, y - 62);
    ctx.lineTo(x + 34, y - 52);
    ctx.lineTo(x + 42, y - 58);
    ctx.lineTo(x + 32, y - 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = gold ? '#e9c53a' : '#8fb84a';
    ctx.beginPath();
    ctx.ellipse(x - 22, y - 8, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,70,20,0.6)';
    ctx.stroke();
  }
  if (stage === 4) {
    const body = gold ? PAL.gold : PAL.pumpkin;
    const px = x;
    const py = y - 18;
    ctx.fillStyle = body;
    ctx.strokeStyle = 'rgba(100,45,5,0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(px, py, 36, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,55,5,0.6)';
    ctx.lineWidth = 1.5;
    for (const off of [-22, -11, 0, 11, 22]) {
      ctx.beginPath();
      ctx.ellipse(px + off * 0.55, py, Math.abs(off) * 0.38 + 6, 25, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(px - 15, py - 12, 9, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b7f2f';
    ctx.strokeStyle = '#2f4a18';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(px - 4, py - 38, 8, 14, 3);
    ctx.fill();
    ctx.stroke();
  }
}

// ---- strawberry: low clumps of three-lobed leaves, runners, white flowers, red berries ----
function trefoil(ctx, x, y, ang, len, fill) {
  for (let i = -1; i <= 1; i++) {
    leaf(ctx, x, y, ang + i * 0.55, len * (i === 0 ? 1 : 0.82), len * 0.34, fill);
  }
}

function berry(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(80,10,25,0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.3);
  ctx.quadraticCurveTo(x - r, y + r * 0.7, x, y + r * 1.25);
  ctx.quadraticCurveTo(x + r, y + r * 0.7, x + r, y - r * 0.3);
  ctx.quadraticCurveTo(x, y - r * 1.1, x - r, y - r * 0.3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe9a0';
  for (const [dx, dy] of [[-0.4, 0], [0.35, 0.05], [0, 0.55], [-0.2, -0.35], [0.3, -0.4]]) {
    ctx.fillRect(x + dx * r - 0.6, y + dy * r - 0.6, 1.5, 1.5);
  }
  ctx.fillStyle = '#3f8a3a';
  for (let q = 0; q < 4; q++) {
    const a = (q / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.4, y - r * 0.85, r * 0.45, 1.6, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function strawberry(ctx, x, y, stage, k, t, gold, ph) {
  if (stage === 0) return seedMound(ctx, x, y, gold);
  const sway = Math.sin(t * 1.5 + ph) * 0.05;
  const g1 = gold ? '#c9c43c' : '#4f9c43';
  const g2 = gold ? '#e5d95e' : '#6fb354';
  const n = [0, 1, 3, 4, 4][stage];
  const len = 11 + 15 * k;
  const angs = [-Math.PI / 2, -2.5, -0.65, -1.9];
  for (let i = 0; i < n; i++) trefoil(ctx, x, y - 3, angs[i] + sway, len, i % 2 ? g1 : g2);
  if (stage === 3) {
    ctx.strokeStyle = '#6aa84f';
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.quadraticCurveTo(x + s * 6, y - len, x + s * 14, y - len - 6);
      ctx.stroke();
      flower(ctx, x + s * 14, y - len - 6, 3.2, '#ffffff', '#f4c630');
    }
    berry(ctx, x - 14, y - 6, 4, '#c9e07a');
  }
  if (stage === 4) {
    const red = gold ? PAL.gold : PAL.strawberry;
    berry(ctx, x - 16, y - 8, 7.5, red);
    berry(ctx, x + 16, y - 10, 7.5, red);
    berry(ctx, x + 2, y - 22, 6.5, red);
  }
}

const PLANTS = {
  radish: { fn: radish, xs: [-56, 0, 56], ys: [-6, 6, -6], scale: 1 },
  tomato: { fn: tomato, xs: [-62, 0, 62], ys: [-4, 6, -4], scale: 1 },
  pumpkin: { fn: pumpkin, xs: [0], ys: [4], scale: 1 },
  strawberry: { fn: strawberry, xs: [-58, 0, 58], ys: [-4, 8, -4], scale: 1 },
};

export function drawCrop(ctx, crop, baseX, baseY, t) {
  const stage = stageOf(crop);
  const p = progress(crop);
  const k = Math.max(0.25, p);
  const def = PLANTS[crop.type];
  if (crop.golden) {
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    const g = ctx.createRadialGradient(baseX, baseY - 30, 6, baseX, baseY - 30, 92);
    g.addColorStop(0, `rgba(255,224,90,${0.65 * pulse})`);
    g.addColorStop(1, 'rgba(255,224,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(baseX - 100, baseY - 130, 200, 170);
  }
  for (let i = 0; i < def.xs.length; i++) {
    def.fn(ctx, baseX + def.xs[i], baseY + def.ys[i], stage, k, t, crop.golden, i * 1.7);
  }
  if (crop.golden) {
    for (let s = 0; s < 4; s++) {
      const a = t * 1.8 + s * 1.57;
      const sx = baseX + Math.cos(a) * (50 + s * 6);
      const sy = baseY - 36 + Math.sin(a * 1.3) * 30;
      ctx.fillStyle = `rgba(255,240,150,${0.55 + 0.45 * Math.sin(t * 6 + s)})`;
      ctx.beginPath();
      for (let q = 0; q < 8; q++) {
        const r = q % 2 === 0 ? 5 : 1.6;
        const an = (q / 8) * Math.PI * 2;
        ctx.lineTo(sx + Math.cos(an) * r, sy + Math.sin(an) * r);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Small harvested-fruit icon for HUD cards and seed packets.
export function drawFruitIcon(ctx, type, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (type === 'radish') {
    leaf(ctx, 0, -8, -1.9, 12, 4, '#5aa84a');
    leaf(ctx, 0, -8, -1.2, 12, 4, '#78bf58');
    disc(ctx, 0, 0, 10, PAL.radish, 'rgba(80,20,30,0.7)');
    ctx.fillStyle = '#f7ecec';
    ctx.beginPath();
    ctx.moveTo(-3, 8);
    ctx.lineTo(0, 17);
    ctx.lineTo(3, 8);
    ctx.fill();
  } else if (type === 'tomato') {
    disc(ctx, 0, 1, 11, PAL.tomato, 'rgba(90,15,10,0.7)');
    disc(ctx, -4, -3, 3, 'rgba(255,255,255,0.5)');
    ctx.fillStyle = '#3f8a3a';
    for (let q = 0; q < 5; q++) {
      const a = (q / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 4, -10 + Math.sin(a) * 2, 4, 1.8, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'pumpkin') {
    ctx.fillStyle = PAL.pumpkin;
    ctx.strokeStyle = 'rgba(100,45,5,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120,55,5,0.6)';
    for (const off of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.ellipse(off * 0.6, 2, Math.abs(off) * 0.5 + 3, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5b7f2f';
    ctx.fillRect(-2, -12, 4, 6);
  } else {
    berry(ctx, 0, -1, 9, PAL.strawberry);
  }
  ctx.restore();
}
