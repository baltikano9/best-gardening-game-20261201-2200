// scenery.js - draws the walled garden: sky and hills, grass, stone wall, picket fence, well,
// scarecrow and the eight soil beds (with their crops and little status labels).
import { FONT, GARDEN, H, PAL, W, WELL } from './config.js';
import { CROPS, isReady, progress, stageName } from './crops.js';
import { needToday, seasonOf } from './garden.js';
import { drawCrop } from './cropart.js';

// small deterministic random for the static decoration
function lcg(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const r1 = lcg(7);
const tufts = [];
for (let i = 0; i < 70; i++) tufts.push({ x: r1() * W, y: 104 + r1() * (H - 104), s: 0.6 + r1() * 0.8 });
const stones = [];
for (let i = 0; i < 80; i++) stones.push({ x: GARDEN.x + 6 + r1() * (GARDEN.w - 12), y: GARDEN.y + 34 + r1() * (GARDEN.h - 40), s: 1 + r1() * 2.2 });
const wallStones = [];
for (let row = 0; row < 2; row++) {
  let x = 14 + (row ? -14 : 0);
  while (x < W) {
    const w = 26 + r1() * 18;
    wallStones.push({ x, y: 90 + row * 16, w, tone: r1() });
    x += w + 2;
  }
}
const flowerSpots = [];
for (let i = 0; i < 26; i++) {
  const edge = i % 3;
  flowerSpots.push({
    x: edge === 0 ? 48 + r1() * 170 : edge === 1 ? 1135 + r1() * 100 : 250 + r1() * 880,
    y: edge === 2 ? 302 + r1() * 16 : 135 + r1() * 360,
    c: Math.floor(r1() * 3),
  });
}

function wobblyPanel(ctx, x, y, w, h, r, fill, edge, lw) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawSky(ctx, state, season, t) {
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, 120);
  g.addColorStop(0, season.sky[0]);
  g.addColorStop(1, season.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 118);
  // soft rolling hills
  ctx.fillStyle = season.hill;
  ctx.beginPath();
  ctx.moveTo(0, 118);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 84 + Math.sin(x * 0.006 + 1) * 14 + Math.sin(x * 0.017) * 6);
  ctx.lineTo(W, 118);
  ctx.fill();
  // grass bands
  ctx.fillStyle = season.grass2;
  for (let y = 120; y < H; y += 56) ctx.fillRect(0, y, W, 28);
  ctx.strokeStyle = season.id === 'winter' ? '#b9cbd6' : '#4e8f36';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const tf of tufts) {
    const sw = Math.sin(t + tf.x) * 1.5;
    ctx.moveTo(tf.x - 3, tf.y);
    ctx.lineTo(tf.x - 4 + sw, tf.y - 7 * tf.s);
    ctx.moveTo(tf.x, tf.y);
    ctx.lineTo(tf.x + sw, tf.y - 9 * tf.s);
    ctx.moveTo(tf.x + 3, tf.y);
    ctx.lineTo(tf.x + 4 + sw, tf.y - 7 * tf.s);
  }
  ctx.stroke();
}

function drawGround(ctx, season) {
  wobblyPanel(ctx, GARDEN.x, GARDEN.y + 20, GARDEN.w, GARDEN.h - 20, 10, PAL.path, '#a38756', 3);
  ctx.fillStyle = PAL.pathDark;
  for (const s of stones) {
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.s * 1.6, s.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (const s of stones) {
      ctx.beginPath();
      ctx.ellipse(s.x + 7, s.y + 4, s.s * 4, s.s * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWall(ctx, season) {
  ctx.fillStyle = PAL.stoneDark;
  ctx.fillRect(0, 88, W, 36);
  for (const s of wallStones) {
    ctx.fillStyle = `rgb(${158 + s.tone * 30},${154 + s.tone * 28},${142 + s.tone * 26})`;
    ctx.beginPath();
    ctx.roundRect(s.x, s.y, s.w, 15, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,55,45,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 118, W, 6);
  if (season.id === 'winter') {
    ctx.fillStyle = '#ffffff';
    for (let x = 10; x < W; x += 54) {
      ctx.beginPath();
      ctx.ellipse(x + 20, 88, 30, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function pickets(ctx, x0, y0, x1, y1, vertical, snow) {
  // wooden picket fence along a straight line, rails first, pickets on top
  ctx.fillStyle = PAL.woodDark;
  if (vertical) {
    ctx.fillRect(x0 - 3, y0, 6, y1 - y0);
    for (let y = y0 + 6; y < y1; y += 24) {
      ctx.fillStyle = PAL.wood;
      ctx.beginPath();
      ctx.moveTo(x0 - 9, y + 20);
      ctx.lineTo(x0 - 9, y + 4);
      ctx.lineTo(x0, y);
      ctx.lineTo(x0 + 9, y + 4);
      ctx.lineTo(x0 + 9, y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PAL.woodDark;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    return;
  }
  ctx.fillRect(x0, y0 + 12, x1 - x0, 5);
  ctx.fillRect(x0, y0 + 26, x1 - x0, 5);
  for (let x = x0 + 4; x < x1; x += 22) {
    ctx.fillStyle = PAL.wood;
    ctx.beginPath();
    ctx.moveTo(x, y0 + 38);
    ctx.lineTo(x, y0 + 6);
    ctx.lineTo(x + 7, y0);
    ctx.lineTo(x + 14, y0 + 6);
    ctx.lineTo(x + 14, y0 + 38);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PAL.woodDark;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    if (snow) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(x + 7, y0 + 3, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFences(ctx, season) {
  const snow = season.id === 'winter';
  pickets(ctx, GARDEN.x - 6, 124, 0, GARDEN.y + GARDEN.h, true, snow);
  pickets(ctx, GARDEN.x + GARDEN.w + 6, 124, 0, GARDEN.y + GARDEN.h, true, snow);
  pickets(ctx, GARDEN.x - 18, GARDEN.y + GARDEN.h - 38, GARDEN.x + GARDEN.w + 18, 0, false, snow);
}

function drawFlowers(ctx, season, t) {
  for (const f of flowerSpots) {
    const col = season.flower[f.c];
    const sw = Math.sin(t * 1.4 + f.x) * 1.5;
    ctx.strokeStyle = season.id === 'winter' ? '#9fb5a5' : '#4b8f3a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y + 9);
    ctx.lineTo(f.x + sw, f.y);
    ctx.stroke();
    ctx.fillStyle = col;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(f.x + sw + Math.cos(a) * 3.4, f.y + Math.sin(a) * 3.4, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f7d54a';
    ctx.beginPath();
    ctx.arc(f.x + sw, f.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWell(ctx, state, t) {
  const { x, y } = WELL;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + 6, y + 38, 58, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // stone cylinder
  ctx.fillStyle = '#9a968b';
  ctx.beginPath();
  ctx.moveTo(x - 46, y - 4);
  ctx.lineTo(x - 46, y + 28);
  ctx.ellipse(x, y + 28, 46, 14, 0, Math.PI, 0, true);
  ctx.lineTo(x + 46, y - 4);
  ctx.fill();
  ctx.strokeStyle = '#5f5b52';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70,66,58,0.6)';
  ctx.lineWidth = 1.3;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5; i++) {
      const bx = x - 40 + i * 20 + (row % 2) * 10;
      ctx.strokeRect(bx, y + row * 11 + 2, 20, 11);
    }
  }
  // rim and dark water
  ctx.fillStyle = '#b9b5a8';
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 46, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a5a7a';
  ctx.beginPath();
  ctx.ellipse(x, y - 4, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y - 3, 14 + Math.sin(t * 2) * 4, 4 + Math.sin(t * 2) * 1.2, 0, 0, Math.PI * 2);
  ctx.stroke();
  // posts, roof, rope and bucket
  ctx.fillStyle = PAL.woodDark;
  ctx.fillRect(x - 40, y - 78, 7, 76);
  ctx.fillRect(x + 33, y - 78, 7, 76);
  ctx.fillRect(x - 40, y - 56, 80, 5);
  ctx.fillStyle = '#9d4f2b';
  ctx.strokeStyle = '#5a2a14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 70);
  ctx.lineTo(x, y - 104);
  ctx.lineTo(x + 58, y - 70);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#d9a46a';
  ctx.lineWidth = 1.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 10, y - 98 + Math.abs(i) * 6);
    ctx.lineTo(x + i * 14, y - 72);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c9b48a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 54);
  ctx.lineTo(x, y - 32);
  ctx.stroke();
  ctx.fillStyle = PAL.wood;
  ctx.strokeStyle = PAL.woodDark;
  ctx.beginPath();
  ctx.roundRect(x - 9, y - 32, 18, 14, 3);
  ctx.fill();
  ctx.stroke();
  // hint when the can is near
  const dx = state.mouse.x - x;
  const dy = state.mouse.y - y;
  if (state.mode === 'play' && dx * dx + dy * dy < 130 * 130) {
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    const label = 'Well - click or W to refill';
    const w = ctx.measureText(label).width + 20;
    wobblyPanel(ctx, x - w / 2, y + 46, w, 24, 12, PAL.cream, PAL.ink, 2);
    ctx.fillStyle = PAL.ink;
    ctx.fillText(label, x, y + 63);
  }
}

function drawScarecrow(ctx, t) {
  const x = 1190;
  const y = 400;
  const sway = Math.sin(t * 1.1) * 0.03;
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -150);
  ctx.moveTo(-46, -100);
  ctx.lineTo(46, -100);
  ctx.stroke();
  ctx.fillStyle = '#3f78b0';
  ctx.beginPath();
  ctx.roundRect(-18, -118, 36, 50, 6);
  ctx.fill();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#e8c04a';
  ctx.fillRect(-9, -104, 12, 11);
  ctx.fillStyle = '#c9553a';
  ctx.fillRect(2, -90, 11, 10);
  ctx.strokeStyle = '#e8d27a';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 2) {
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(i * 46, -100);
      ctx.lineTo(i * (52 + k * 2), -108 + k * 6);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#f2d9a8';
  ctx.beginPath();
  ctx.arc(0, -136, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAL.ink;
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(-7, -140, 3, 3);
  ctx.fillRect(4, -140, 3, 3);
  ctx.beginPath();
  ctx.arc(0, -132, 5, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = '#d8b050';
  ctx.beginPath();
  ctx.ellipse(0, -148, 27, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -150);
  ctx.quadraticCurveTo(0, -176, 14, -150);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function dropShape(ctx, x, y, r, fill, edge) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.5);
  ctx.quadraticCurveTo(x + r * 1.2, y, x, y + r);
  ctx.quadraticCurveTo(x - r * 1.2, y, x, y - r * 1.5);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}
export { dropShape };

function drawBed(ctx, state, bed, t) {
  const { x, y, w, h } = bed;
  const selected = state.selected === bed.i;
  const hovered = state.hover === bed.i;
  const wet = bed.damp || bed.water > 0 || state.raining;
  // shadow and wooden frame
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 7, w, h, 14);
  ctx.fill();
  const fg = ctx.createLinearGradient(0, y, 0, y + h);
  fg.addColorStop(0, PAL.woodLight);
  fg.addColorStop(1, PAL.wood);
  wobblyPanel(ctx, x, y, w, h, 14, fg, PAL.woodDark, 3);
  // soil
  const sg = ctx.createLinearGradient(0, y + 8, 0, y + h - 8);
  sg.addColorStop(0, wet ? '#4f3220' : '#74492b');
  sg.addColorStop(1, wet ? '#3b2415' : '#5d3a21');
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 9);
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,15,5,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // furrows: a dark groove with a light ridge above
  for (let k = 0; k < 4; k++) {
    const fy = y + 34 + k * 26;
    ctx.strokeStyle = 'rgba(255,230,190,0.13)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 18, fy - 3);
    ctx.lineTo(x + w - 18, fy - 3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(25,10,0,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 18, fy + 2);
    ctx.lineTo(x + w - 18, fy + 2);
    ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = 'rgba(140,200,240,0.55)';
    for (let i = 0; i < 6; i++) {
      const gx = x + 24 + ((i * 53 + bed.i * 17) % (w - 48));
      const gy = y + 24 + ((i * 37 + bed.i * 11) % 80);
      ctx.fillRect(gx, gy, 2.4, 2.4);
    }
  }
  if (hovered && !selected) {
    ctx.fillStyle = 'rgba(255,245,200,0.1)';
    ctx.beginPath();
    ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 9);
    ctx.fill();
  }
  // crop
  if (bed.crop) {
    ctx.save();
    if (bed.pop > 0) {
      const s = 1 + 0.1 * Math.sin(bed.pop * Math.PI);
      ctx.translate(bed.cx, y + 118);
      ctx.scale(s, s);
      ctx.translate(-bed.cx, -(y + 118));
    }
    drawCrop(ctx, bed.crop, bed.cx, y + 118, t);
    ctx.restore();
    if (isReady(bed.crop)) {
      const bob = Math.sin(t * 4 + bed.i) * 3;
      ctx.fillStyle = PAL.cream;
      ctx.strokeStyle = bed.crop.golden ? PAL.gold : PAL.coinDark;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bed.cx, y + 17 + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.coinDark;
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('H', bed.cx, y + 22 + bob);
    }
  }
  drawBedLabel(ctx, state, bed);
  if (selected) drawSelection(ctx, bed, t);
}

function drawBedLabel(ctx, state, bed) {
  const { x, y, w, h } = bed;
  const sx = x + 12;
  const sy = y + h - 34;
  const sw = w - 24;
  wobblyPanel(ctx, sx, sy, sw, 24, 8, 'rgba(251,241,214,0.94)', 'rgba(58,38,22,0.8)', 1.6);
  ctx.textAlign = 'left';
  ctx.font = `bold 11px ${FONT}`;
  ctx.fillStyle = PAL.ink;
  if (!bed.crop) {
    ctx.fillStyle = '#7a6244';
    ctx.fillText('Empty - press 1-4 to plant', sx + 8, sy + 16);
    return;
  }
  const c = CROPS[bed.crop.type];
  ctx.fillText(`${bed.crop.golden ? 'Golden ' : ''}${c.name} - ${stageName(bed.crop)}`, sx + 8, sy + 15);
  // growth meter along the bottom of the label
  ctx.fillStyle = 'rgba(58,38,22,0.25)';
  ctx.fillRect(sx + 8, sy + 19, sw - 16, 2);
  ctx.fillStyle = bed.crop.golden ? PAL.gold : PAL.leaf;
  ctx.fillRect(sx + 8, sy + 19, (sw - 16) * progress(bed.crop), 2);
  // water pips (filled = watered today)
  if (isReady(bed.crop)) return;
  const need = needToday(bed);
  if (need === 0) {
    ctx.textAlign = 'right';
    ctx.fillStyle = PAL.waterDark;
    ctx.fillText('damp', sx + sw - 8, sy + 15);
    return;
  }
  for (let i = 0; i < need; i++) {
    const px = sx + sw - 12 - (need - 1 - i) * 13;
    dropShape(ctx, px, sy + 12, 4.5, bed.water > i ? PAL.water : 'rgba(255,255,255,0.0)', PAL.waterDark);
  }
}

function drawSelection(ctx, bed, t) {
  const { x, y, w, h } = bed;
  ctx.save();
  ctx.setLineDash([9, 6]);
  ctx.lineDashOffset = -t * 18;
  ctx.strokeStyle = '#fff6c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - 5, y - 5, w + 10, h + 10, 17);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = PAL.coin;
  ctx.lineWidth = 3.5;
  const L = 18;
  for (const [cx, cy, sx, sy] of [[x - 5, y - 5, 1, 1], [x + w + 5, y - 5, -1, 1], [x - 5, y + h + 5, 1, -1], [x + w + 5, y + h + 5, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * L, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * L);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWorld(ctx, state, t) {
  const season = seasonOf(state.day);
  drawSky(ctx, state, season, t);
  drawGround(ctx, season);
  drawWall(ctx, season);
  drawFences(ctx, season);
  drawFlowers(ctx, season, t);
  drawWell(ctx, state, t);
  drawScarecrow(ctx, t);
  for (const bed of state.beds) drawBed(ctx, state, bed, t);
}
