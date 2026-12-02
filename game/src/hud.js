// hud.js - everything drawn on top of the garden: coins, calendar strip, seed and harvest
// inventories, the can gauge, and the title / pause / day-summary / festival / retry screens.
// Same hand-made look as the garden: cream paper panels, brown ink, stitched edges.
import { DAYS_PER_SEASON, FONT, GOAL, H, LAST_DAY, PAL, SEASONS, W } from './config.js';
import { CROPS, CROP_ORDER, seasonPriceMult } from './crops.js';
import { dayInSeason, needToday, seasonIndex, seasonOf } from './garden.js';
import { canAffordSeed, saturation, sellPrice } from './economy.js';
import { drawFruitIcon } from './cropart.js';
import { drawCan } from './can.js';
import { dropShape } from './scenery.js';
import { phaseOf } from './ambient.js';

export const RECTS = {
  endDay: { x: 1046, y: 52, w: 118, h: 26 },
  mute: { x: 1172, y: 52, w: 34, h: 26 },
  pause: { x: 1212, y: 52, w: 34, h: 26 },
  seeds: CROP_ORDER.map((type, i) => ({ type, x: 26 + i * 102, y: 578, w: 96, h: 124 })),
};

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// What did a click at (x, y) land on in the HUD?
export function hudHit(x, y) {
  if (inside(RECTS.endDay, x, y)) return { kind: 'endday' };
  if (inside(RECTS.mute, x, y)) return { kind: 'mute' };
  if (inside(RECTS.pause, x, y)) return { kind: 'pause' };
  for (const r of RECTS.seeds) if (inside(r, x, y)) return { kind: 'seed', type: r.type };
  return null;
}

function txt(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function panel(ctx, x, y, w, h, fill = PAL.cream) {
  ctx.fillStyle = 'rgba(40,25,10,0.22)';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 5, w, h, 16);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = PAL.stitch;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 11);
  ctx.stroke();
  ctx.restore();
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = PAL.coin;
  ctx.strokeStyle = PAL.coinDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(x - r * 0.35, y - r * 0.5, r * 0.18, r * 0.6);
}

function sunIcon(ctx, x, y, r, t) {
  ctx.strokeStyle = '#f0a020';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2));
    ctx.lineTo(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6));
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd24a';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function rainIcon(ctx, x, y, s) {
  ctx.fillStyle = '#b8c6d6';
  ctx.strokeStyle = '#5a6f86';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x - 7 * s, y, 7 * s, 0, Math.PI * 2);
  ctx.arc(x + 1 * s, y - 5 * s, 9 * s, 0, Math.PI * 2);
  ctx.arc(x + 9 * s, y, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 3; i++) dropShape(ctx, x - 7 * s + i * 8 * s, y + 13 * s, 2.4 * s, PAL.water, null);
}

function coinPanel(ctx, state) {
  panel(ctx, 14, 10, 242, 66);
  coinIcon(ctx, 44, 44, 17);
  txt(ctx, String(state.coins), 70, 54, 30, PAL.ink);
  txt(ctx, `goal ${GOAL} by Autumn's end`, 70, 27, 12, '#7a6244');
  const f = Math.min(1, state.coins / GOAL);
  ctx.fillStyle = 'rgba(58,38,22,0.2)';
  ctx.beginPath();
  ctx.roundRect(70, 60, 168, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = f >= 1 ? PAL.coin : PAL.leaf;
  ctx.beginPath();
  ctx.roundRect(70, 60, Math.max(7, 168 * f), 7, 3.5);
  ctx.fill();
}

function calendar(ctx, state, t) {
  const si = seasonIndex(state.day);
  const season = SEASONS[si];
  const dis = dayInSeason(state.day);
  panel(ctx, 268, 8, 744, 78);
  txt(ctx, `${season.name.toUpperCase()}  -  day ${dis} of ${DAYS_PER_SEASON}  -  ${season.favour}`, 640, 29, 15, PAL.ink, 'center');
  for (let i = 0; i < 4; i++) {
    const sx = 280 + i * 180;
    const cur = i === si;
    ctx.fillStyle = cur ? season.accent + '66' : 'rgba(58,38,22,0.06)';
    ctx.strokeStyle = cur ? PAL.ink : 'rgba(58,38,22,0.25)';
    ctx.lineWidth = cur ? 2 : 1;
    ctx.beginPath();
    ctx.roundRect(sx, 36, 168, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = i === 3 ? 0.6 : 1;
    txt(ctx, SEASONS[i].name, sx + 8, 50, 11, PAL.ink);
    if (i < 3) drawFruitIcon(ctx, ['radish', 'tomato', 'pumpkin'][i], sx + 154, 47, 0.42);
    else txt(ctx, 'frost', sx + 160, 50, 10, '#4a6f94', 'right');
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const g = i * DAYS_PER_SEASON + d;
      const cx = sx + 17 + (d - 1) * 22.5;
      const cy = 67;
      const showRain = g >= state.day && g <= state.day + 3 && state.rain[g - 1];
      if (g === LAST_DAY) {
        ctx.fillStyle = '#c9553a';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx, cy - 17);
        ctx.lineTo(cx + 9, cy - 14);
        ctx.lineTo(cx, cy - 11);
        ctx.fill();
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 6);
        ctx.lineTo(cx, cy - 17);
        ctx.stroke();
      }
      if (g === state.day) {
        ctx.fillStyle = state.raining ? '#9cc7e8' : PAL.gold;
        ctx.strokeStyle = PAL.ink;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, 8.5 + Math.sin(t * 4) * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (showRain) dropShape(ctx, cx, cy, 4, '#2f78a8', null);
      } else if (showRain) {
        dropShape(ctx, cx, cy, 5.5, PAL.water, PAL.waterDark);
      } else if (g < state.day) {
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(58,38,22,0.7)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
}

function clockPanel(ctx, state, t) {
  panel(ctx, 1030, 8, 236, 78);
  txt(ctx, `Day ${Math.min(state.day, LAST_DAY)}/${LAST_DAY}`, 1046, 31, 18, PAL.ink);
  txt(ctx, state.raining ? 'Rainy' : 'Sunny', 1194, 31, 13, '#5a6f86', 'right');
  if (state.raining) rainIcon(ctx, 1230, 24, 0.9);
  else sunIcon(ctx, 1230, 22, 8, t);
  // sun clock: morning to dusk
  const ph = phaseOf(state);
  ctx.fillStyle = 'rgba(58,38,22,0.2)';
  ctx.beginPath();
  ctx.roundRect(1046, 40, 204, 6, 3);
  ctx.fill();
  const g = ctx.createLinearGradient(1046, 0, 1250, 0);
  g.addColorStop(0, '#ffd24a');
  g.addColorStop(0.7, '#f08a3a');
  g.addColorStop(1, '#4a4a9a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(1046, 40, Math.max(6, 204 * ph), 6, 3);
  ctx.fill();
  ctx.fillStyle = ph >= 1 ? '#c9d4ff' : '#ffd24a';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(1046 + 204 * ph, 43, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // buttons
  const e = RECTS.endDay;
  const glow = ph >= 1 ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
  ctx.fillStyle = glow > 0 ? `rgb(${Math.round(120 + glow * 70)},${Math.round(180 + glow * 20)},90)` : '#8ccf6a';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(e.x, e.y, e.w, e.h, 9);
  ctx.fill();
  ctx.stroke();
  txt(ctx, 'End day  [N]', e.x + e.w / 2, e.y + 18, 13, PAL.ink, 'center');
  for (const key of ['mute', 'pause']) {
    const r = RECTS[key];
    ctx.fillStyle = PAL.creamEdge;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.strokeStyle = PAL.ink;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    if (key === 'pause') {
      ctx.fillRect(cx - 5, cy - 6, 3.5, 12);
      ctx.fillRect(cx + 1.5, cy - 6, 3.5, 12);
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 3);
      ctx.lineTo(cx - 3, cy - 3);
      ctx.lineTo(cx + 2, cy - 7);
      ctx.lineTo(cx + 2, cy + 7);
      ctx.lineTo(cx - 3, cy + 3);
      ctx.lineTo(cx - 7, cy + 3);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 1.8;
      if (state.muted) {
        ctx.beginPath();
        ctx.moveTo(cx + 5, cy - 4);
        ctx.lineTo(cx + 11, cy + 4);
        ctx.moveTo(cx + 11, cy - 4);
        ctx.lineTo(cx + 5, cy + 4);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx + 3, cy, 5, -0.9, 0.9);
        ctx.stroke();
      }
    }
  }
}

function seedPanel(ctx, state) {
  panel(ctx, 14, 548, 430, 164);
  txt(ctx, 'SEEDS', 30, 570, 14, PAL.ink);
  txt(ctx, `plants in bed ${state.selected + 1}  (keys 1-4)`, 428, 570, 12, '#7a6244', 'right');
  for (const r of RECTS.seeds) {
    const c = CROPS[r.type];
    const have = state.seeds[r.type];
    const ok = canAffordSeed(state, r.type);
    ctx.globalAlpha = ok ? 1 : 0.45;
    ctx.fillStyle = '#f2e2b4';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.arc(r.x + 16, r.y + 16, 11, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, c.key, r.x + 16, r.y + 21, 14, PAL.cream, 'center');
    drawFruitIcon(ctx, r.type, r.x + r.w / 2 + 6, r.y + 44, 1.1);
    txt(ctx, c.name, r.x + r.w / 2, r.y + 80, 13, PAL.ink, 'center');
    txt(ctx, have > 0 ? `x${have} in stock` : 'none left', r.x + r.w / 2, r.y + 98, 12, have > 0 ? '#3d7a3a' : '#a02a1a', 'center');
    coinIcon(ctx, r.x + 20, r.y + 112, 6);
    txt(ctx, `${c.seed}  -  ${c.grow}d`, r.x + 30, r.y + 117, 12, PAL.ink);
    ctx.globalAlpha = 1;
  }
}

function harvestPanel(ctx, state) {
  panel(ctx, 836, 548, 430, 164);
  txt(ctx, 'HARVEST BASKET', 852, 570, 14, PAL.ink);
  txt(ctx, `earned today +${state.earnedToday}`, 1250, 570, 13, '#8a5a10', 'right');
  const season = seasonOf(state.day);
  CROP_ORDER.forEach((type, i) => {
    const x = 848 + i * 102;
    const y = 578;
    const price = sellPrice(state, type);
    const bonus = seasonPriceMult(type, season.id) > 1;
    ctx.fillStyle = bonus ? '#fbe6a0' : '#f2e2b4';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = bonus ? 2.6 : 2;
    ctx.beginPath();
    ctx.roundRect(x, y, 96, 124, 11);
    ctx.fill();
    ctx.stroke();
    drawFruitIcon(ctx, type, x + 48, y + 38, 1.1);
    txt(ctx, `x${state.harvested[type]}`, x + 48, y + 74, 20, PAL.ink, 'center');
    txt(ctx, CROPS[type].name, x + 48, y + 92, 12, '#7a6244', 'center');
    coinIcon(ctx, x + 22, y + 109, 6);
    txt(ctx, `${price}`, x + 32, y + 114, 13, saturation(state, type) < 1 ? '#a0501a' : PAL.ink);
    if (bonus) {
      ctx.fillStyle = PAL.coin;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x + 56, y + 99, 34, 18, 9);
      ctx.fill();
      ctx.stroke();
      txt(ctx, 'x2', x + 73, y + 112, 12, PAL.ink, 'center');
    }
  });
}

function canPanel(ctx, state) {
  panel(ctx, 456, 548, 368, 164);
  drawCan(ctx, 518, 616, 0.9, -0.05, state.can.water / state.can.max);
  txt(ctx, 'WATERING CAN', 580, 570, 14, PAL.ink);
  for (let i = 0; i < state.can.max; i++) {
    ctx.fillStyle = i < state.can.water ? PAL.water : 'rgba(58,38,22,0.15)';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(580 + i * 23, 580, 20, 16, 4);
    ctx.fill();
    ctx.stroke();
  }
  txt(ctx, `${state.can.water} / ${state.can.max} water`, 580, 618, 14, state.can.water === 0 ? PAL.tomato : PAL.ink);
  const bed = state.beds[state.selected];
  let line = `Bed ${bed.i + 1}: empty`;
  if (bed.crop) {
    const need = needToday(bed);
    line = `Bed ${bed.i + 1}: ${CROPS[bed.crop.type].name} - ${need === 0 ? 'damp, no water' : `needs ${need} water`}`;
  }
  txt(ctx, line, 580, 638, 12, '#5a4228', 'left', 'normal');
  txt(ctx, 'Click bed: select + water   Space: water   H: harvest', 640, 668, 12, '#5a4228', 'center', 'normal');
  txt(ctx, '1-4 plant   W refill at well   Arrows: choose bed', 640, 685, 12, '#5a4228', 'center', 'normal');
  txt(ctx, 'N end day   P pause   M mute   R restart', 640, 702, 12, '#5a4228', 'center', 'normal');
}

export function drawHud(ctx, state, t) {
  coinPanel(ctx, state);
  calendar(ctx, state, t);
  clockPanel(ctx, state, t);
  seedPanel(ctx, state);
  harvestPanel(ctx, state);
  canPanel(ctx, state);
  if (state.mode === 'play' && phaseOf(state) >= 1 && !state.raining) {
    const a = 0.7 + 0.3 * Math.sin(t * 5);
    ctx.globalAlpha = a;
    txt(ctx, 'Dusk falls - press N to end the day', 640, 530, 16, '#fff6c8', 'center');
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- overlays

function dim(ctx, a) {
  ctx.fillStyle = `rgba(24,30,18,${a})`;
  ctx.fillRect(0, 0, W, H);
}

function stepCard(ctx, x, y, n, label, sub, icon, t) {
  ctx.fillStyle = '#f2e2b4';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, 150, 100, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(x + 18, y + 18, 11, 0, Math.PI * 2);
  ctx.fill();
  txt(ctx, String(n), x + 18, y + 23, 14, PAL.cream, 'center');
  icon(x + 75, y + 44 + Math.sin(t * 3 + n) * 2);
  txt(ctx, label, x + 75, y + 78, 17, PAL.ink, 'center');
  txt(ctx, sub, x + 75, y + 93, 11, '#7a6244', 'center', 'normal');
}

function titleScreen(ctx, state, t) {
  dim(ctx, 0.55);
  panel(ctx, 240, 60, 800, 600);
  ctx.lineWidth = 7;
  ctx.strokeStyle = PAL.cream;
  ctx.font = `bold 56px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeText('HIKARI GARDEN', 640, 140);
  txt(ctx, 'HIKARI GARDEN', 640, 140, 56, '#3d7a3a', 'center');
  txt(ctx, 'a small walled garden, one season at a time', 640, 172, 17, '#7a6244', 'center', 'normal');
  const steps = [
    ['Plant', 'keys 1-4', (x, y) => drawFruitIcon(ctx, 'radish', x, y, 1.4)],
    ['Water', 'click or Space', (x, y) => drawCan(ctx, x + 6, y, 0.7, -0.1, 0.8)],
    ['Harvest', 'press H', (x, y) => drawFruitIcon(ctx, 'tomato', x, y, 1.4)],
    ['Sell', 'coins at once', (x, y) => coinIcon(ctx, x, y, 17)],
  ];
  steps.forEach((s, i) => {
    stepCard(ctx, 295 + i * 180, 200, i + 1, s[0], s[1], s[2], t);
    if (i < 3) txt(ctx, '>', 295 + i * 180 + 165, 258, 22, PAL.coinDark, 'center');
  });
  txt(ctx, `Earn ${GOAL} coins before the end of Autumn (day ${LAST_DAY}).`, 640, 345, 23, PAL.ink, 'center');
  txt(ctx, 'Crops pay off on different days: plant now for what the season will reward.', 640, 372, 15, '#5a4228', 'center', 'normal');
  SEASONS.forEach((s, i) => {
    const x = 265 + i * 190;
    ctx.fillStyle = s.accent + '77';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(x, 395, 180, 54, 10);
    ctx.fill();
    ctx.stroke();
    txt(ctx, s.name, x + 90, 414, 14, PAL.ink, 'center');
    const words = s.favour.split(' ');
    const half = Math.ceil(words.length / 2);
    txt(ctx, words.slice(0, half).join(' '), x + 90, 429, 11, PAL.ink, 'center', 'normal');
    txt(ctx, words.slice(half).join(' '), x + 90, 442, 11, PAL.ink, 'center', 'normal');
  });
  const lines = [
    'Click a bed to select it and water it.  Space waters.  1-4 plant a seed.  H harvests.',
    'The can holds 10 water: click the well (or press W near it) to refill.',
    'Rain waters every bed for free.  A bed watered yesterday stays damp.  Thirsty crops only wait.',
    'N ends the day and shows the forecast.   P pause   M mute   R restart',
  ];
  lines.forEach((l, i) => txt(ctx, l, 640, 487 + i * 24, 14, PAL.ink, 'center', 'normal'));
  txt(ctx, 'Golden sprouts are rare - they sell for 5x.', 640, 596, 14, '#a8741a', 'center');
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
  txt(ctx, 'Press Enter or click to begin', 640, 636, 21, '#3d7a3a', 'center');
  ctx.globalAlpha = 1;
}

function pauseScreen(ctx) {
  dim(ctx, 0.5);
  panel(ctx, 440, 190, 400, 340);
  txt(ctx, 'Paused', 640, 262, 42, PAL.ink, 'center');
  const l = ['Space / click  water the bed', '1-4  plant seeds   H  harvest', 'W  refill the can at the well', 'N  end the day   M  mute', 'R  restart the season'];
  l.forEach((s, i) => txt(ctx, s, 640, 312 + i * 28, 16, '#5a4228', 'center', 'normal'));
  txt(ctx, 'Press P to resume', 640, 490, 20, '#3d7a3a', 'center');
}

function starField(ctx, t) {
  for (let i = 0; i < 40; i++) {
    const x = (i * 197) % W;
    const y = 10 + ((i * 89) % 80);
    ctx.fillStyle = `rgba(255,250,210,${0.4 + 0.4 * Math.sin(t * 2 + i)})`;
    ctx.fillRect(x, y, 2.5, 2.5);
  }
}

function summaryScreen(ctx, state, t) {
  const s = state.summary;
  if (!s) return;
  starField(ctx, t);
  panel(ctx, 340, 140, 600, 440);
  txt(ctx, `Day ${s.day} complete`, 640, 202, 38, PAL.ink, 'center');
  txt(ctx, s.seasonChange ? `A new season dawns: ${s.tomorrowSeason}!` : `${seasonOf(s.day).name}, day ${dayInSeason(s.day)} of ${DAYS_PER_SEASON}`, 640, 230, 15, '#7a6244', 'center', 'normal');
  coinIcon(ctx, 400, 275, 14);
  txt(ctx, `Coins earned today: +${s.earned}`, 424, 282, 20, PAL.ink);
  txt(ctx, `You now hold ${state.coins} of ${GOAL}`, 424, 308, 14, '#7a6244', 'left', 'normal');
  const g = s.grew;
  txt(ctx, `Growth: ${g} crop${g === 1 ? '' : 's'} grew, ${s.stalled} stalled (thirsty or out of season)`, 640, 352, 16, PAL.ink, 'center');
  txt(ctx, `${s.ready} crop${s.ready === 1 ? ' is' : 's are'} ripe and waiting - nothing spoils.`, 640, 378, 14, '#3d7a3a', 'center', 'normal');
  ctx.strokeStyle = PAL.stitch;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(380, 400);
  ctx.lineTo(900, 400);
  ctx.stroke();
  ctx.setLineDash([]);
  txt(ctx, "Tomorrow's forecast", 640, 428, 15, '#7a6244', 'center');
  if (s.tomorrowRain) {
    rainIcon(ctx, 540, 462, 1.3);
    txt(ctx, 'Rain! Every bed waters itself.', 580, 468, 20, '#2f78a8');
  } else {
    sunIcon(ctx, 540, 460, 14, t);
    txt(ctx, 'Sunny - bring the can.', 580, 468, 20, '#a8741a');
  }
  txt(ctx, s.afterRain ? 'The day after: rain is on the way.' : 'The day after: dry skies.', 640, 500, 14, '#5a4228', 'center', 'normal');
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
  txt(ctx, `Press N or click to begin day ${s.day + 1}`, 640, 548, 19, '#3d7a3a', 'center');
  ctx.globalAlpha = 1;
}

function bunting(ctx, t) {
  const cols = ['#d8402f', '#f2b632', '#5fa04e', '#5aa9d6', '#d96aa0'];
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.quadraticCurveTo(320, 120, 640, 50);
  ctx.quadraticCurveTo(960, 120, W, 40);
  ctx.stroke();
  for (let i = 0; i < 26; i++) {
    const u = i / 25;
    const x = u * W;
    const y = 40 + 52 * Math.sin(((u * 2) % 1) * Math.PI) * 0.9;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x + 11, y);
    ctx.lineTo(x, y + 24 + Math.sin(t * 3 + i) * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function winScreen(ctx, state, t) {
  dim(ctx, 0.35);
  bunting(ctx, t);
  panel(ctx, 310, 150, 660, 420);
  ctx.lineWidth = 7;
  ctx.strokeStyle = PAL.cream;
  ctx.font = `bold 50px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.strokeText('HARVEST FESTIVAL!', 640, 228);
  txt(ctx, 'HARVEST FESTIVAL!', 640, 228, 50, '#c9553a', 'center');
  txt(ctx, `The village cheers: ${state.coins} coins by day ${state.day}.`, 640, 268, 20, PAL.ink, 'center');
  CROP_ORDER.forEach((type, i) => {
    const x = 400 + i * 130;
    drawFruitIcon(ctx, type, x + 40, 330 + Math.sin(t * 3 + i) * 3, 1.5);
    txt(ctx, `x${state.harvested[type]}`, x + 40, 380, 20, PAL.ink, 'center');
    txt(ctx, CROPS[type].name, x + 40, 398, 12, '#7a6244', 'center', 'normal');
  });
  txt(ctx, `${state.harvests} harvests   -   ${state.goldenFound} golden sprout${state.goldenFound === 1 ? '' : 's'}`, 640, 440, 17, PAL.ink, 'center');
  txt(ctx, `Total earned: ${state.totalEarned} coins over ${state.day} days`, 640, 468, 15, '#7a6244', 'center', 'normal');
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
  txt(ctx, 'Press R to garden again', 640, 530, 21, '#3d7a3a', 'center');
  ctx.globalAlpha = 1;
}

function loseScreen(ctx, state, t) {
  dim(ctx, 0.5);
  panel(ctx, 340, 160, 600, 400);
  txt(ctx, "Autumn's end", 640, 226, 44, PAL.ink, 'center');
  txt(ctx, `The festival needed ${GOAL} coins. You gathered ${state.coins}.`, 640, 264, 19, '#a02a1a', 'center');
  txt(ctx, 'Season tally', 640, 306, 15, '#7a6244', 'center');
  CROP_ORDER.forEach((type, i) => {
    const x = 380 + i * 130;
    drawFruitIcon(ctx, type, x + 40, 346, 1.3);
    txt(ctx, `x${state.harvested[type]}`, x + 40, 390, 18, PAL.ink, 'center');
  });
  txt(ctx, `${state.harvests} harvests - ${state.totalEarned} coins earned in total`, 640, 428, 15, PAL.ink, 'center', 'normal');
  const tips = ['Tip: plant tomatoes late in Spring so they ripen for Summer.', 'Tip: plant pumpkins by mid-Summer to catch the Autumn price.', 'Tip: sell a mix of crops - a flood of one crop sells cheaper for days.', 'Tip: a bed watered yesterday is damp and needs less today.'];
  txt(ctx, tips[state.totalEarned % tips.length], 640, 462, 14, '#3d7a3a', 'center', 'normal');
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
  txt(ctx, 'Press R to try again', 640, 520, 21, '#3d7a3a', 'center');
  ctx.globalAlpha = 1;
}

export function drawOverlay(ctx, state, t) {
  if (state.mode === 'title') titleScreen(ctx, state, t);
  else if (state.mode === 'paused') pauseScreen(ctx);
  else if (state.mode === 'summary') summaryScreen(ctx, state, t);
  else if (state.mode === 'win') winScreen(ctx, state, t);
  else if (state.mode === 'lose') loseScreen(ctx, state, t);
}
