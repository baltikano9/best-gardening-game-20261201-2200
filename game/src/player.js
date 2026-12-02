// player.js - the gardener's tools: plant, water, harvest, the can and the well; plus how the
// mouse and the keys reach them while the game is in play.
import { CAN_MAX, WELL } from './config.js';
import { CROPS, CROP_ORDER, isReady, newCrop } from './crops.js';
import { bedAt, needToday } from './garden.js';
import { earn, reachedGoal, sellPrice, spend } from './economy.js';
import { coinBurst, droplets, floatText, leaves, puff, sparkle, splash, toast } from './fx.js';
import { sfx } from './audio.js';
import { spoutPoint } from './can.js';

export function selectedBed(state) {
  return state.beds[state.selected];
}

export function plant(state, type) {
  const bed = selectedBed(state);
  const c = CROPS[type];
  if (bed.crop) {
    toast(bed.crop && isReady(bed.crop) ? 'Harvest this bed first (H)' : 'This bed is already growing - pick another');
    sfx.nope();
    return false;
  }
  if (state.seeds[type] > 0) {
    state.seeds[type]--;
  } else if (!spend(state, c.seed)) {
    toast(`Need ${c.seed} coins for ${c.name} seeds`);
    sfx.nope();
    return false;
  } else {
    toast(`Bought ${c.name} seeds for ${c.seed}`);
  }
  bed.crop = newCrop(type);
  bed.pop = 1;
  if (state.raining) bed.water = c.water;
  state.plantings++;
  puff(bed.cx, bed.y + 118, '#8a5a35', 12);
  sfx.plant();
  if (bed.crop.golden) {
    state.goldenFound++;
    sparkle(bed.cx, bed.y + 90, 22);
    sfx.golden();
    toast('A golden sprout! It will sell for 5x', '#a8741a');
  }
  return true;
}

export function waterBed(state, bed) {
  if (!bed.crop) {
    toast('Plant a seed first (keys 1-4)');
    return false;
  }
  if (isReady(bed.crop)) {
    toast('Ripe! Press H to harvest');
    return false;
  }
  if (state.raining) {
    toast('The rain has watered every bed');
    return false;
  }
  const need = needToday(bed);
  if (bed.water >= need) {
    toast(need === 0 ? 'Still damp from yesterday - no water needed' : 'This bed has had enough water today');
    return false;
  }
  if (state.can.water <= 0) {
    toast('The can is empty - refill at the well (W)', '#a02a1a');
    sfx.nope();
    return false;
  }
  state.can.water--;
  bed.water++;
  state.pour = 0.4;
  droplets(spoutPoint(state).x, spoutPoint(state).y, 6);
  droplets(bed.cx + (Math.random() - 0.5) * 60, bed.y + 100, 3);
  sfx.water();
  if (bed.water >= need) {
    floatText(bed.cx, bed.y + 60, 'Watered!', '#2f78a8', 18);
    sparkle(bed.cx, bed.y + 100, 6, '#bfe6ff');
  }
  return true;
}

export function harvest(state, bed) {
  if (!bed.crop) {
    toast('Nothing planted here');
    return false;
  }
  if (!isReady(bed.crop)) {
    toast('Not ripe yet - keep it watered');
    sfx.nope();
    return false;
  }
  const type = bed.crop.type;
  const golden = bed.crop.golden;
  const value = sellPrice(state, type, golden);
  earn(state, value);
  state.harvested[type]++;
  state.sold[type]++;
  state.harvests++;
  bed.crop = null;
  bed.pop = 0;
  coinBurst(bed.cx, bed.y + 70, golden ? 14 : 8);
  leaves(bed.cx, bed.y + 100, 8);
  floatText(bed.cx, bed.y + 56, `+${value}`, golden ? '#a8741a' : '#8a5a10', 28);
  sfx.harvest();
  sfx.coin();
  if (golden) {
    sparkle(bed.cx, bed.y + 70, 24);
    sfx.golden();
    toast(`Golden ${CROPS[type].name}! +${value} coins`, '#a8741a');
  }
  return true;
}

export function refill(state, force) {
  const dx = state.mouse.x - WELL.x;
  const dy = state.mouse.y - WELL.y;
  if (!force && dx * dx + dy * dy > 130 * 130) {
    toast('Carry the can to the well, then press W (or click the well)');
    return false;
  }
  if (state.can.water >= CAN_MAX) {
    toast('The can is already full');
    return false;
  }
  state.can.water = CAN_MAX;
  splash(WELL.x, WELL.y - 6, 14);
  sfx.well();
  toast('Can refilled - 10 water', '#2f78a8');
  return true;
}

export function selectBed(state, i) {
  state.selected = ((i % state.beds.length) + state.beds.length) % state.beds.length;
}

function moveSelection(state, dx, dy) {
  const cols = 4;
  const r = Math.floor(state.selected / cols);
  const c = state.selected % cols;
  const nc = (c + dx + cols) % cols;
  const nr = (r + dy + 2) % 2;
  state.selected = nr * cols + nc;
}

// Space / click: harvest a ripe bed, otherwise water it.
export function useTool(state, bed) {
  if (bed.crop && isReady(bed.crop)) return harvest(state, bed);
  return waterBed(state, bed);
}

// Keys while the game is in play. Returns true when it handled the key.
export function toolKey(state, key) {
  const k = key.toLowerCase();
  const idx = ['1', '2', '3', '4'].indexOf(k);
  if (idx >= 0) {
    plant(state, CROP_ORDER[idx]);
    return true;
  }
  if (k === ' ') {
    waterBed(state, selectedBed(state));
    return true;
  }
  if (k === 'h') {
    harvest(state, selectedBed(state));
    return true;
  }
  if (k === 'w') {
    refill(state, false);
    return true;
  }
  if (k === 'arrowleft') return moveSelection(state, -1, 0), true;
  if (k === 'arrowright') return moveSelection(state, 1, 0), true;
  if (k === 'arrowup') return moveSelection(state, 0, -1), true;
  if (k === 'arrowdown') return moveSelection(state, 0, 1), true;
  return false;
}

// Mouse press on the garden (HUD buttons are handled before this).
export function clickGarden(state, x, y) {
  const dx = x - WELL.x;
  const dy = y - WELL.y;
  if (dx * dx + dy * dy < 70 * 70) return refill(state, true), true;
  const bed = bedAt(state, x, y);
  if (!bed) return false;
  selectBed(state, bed.i);
  useTool(state, bed);
  return true;
}

// Per-frame: hover tracking, holding the mouse keeps pouring, pour timer, winning.
export function updatePlayer(state, dt) {
  const bed = bedAt(state, state.mouse.x, state.mouse.y);
  state.hover = bed ? bed.i : -1;
  if (state.pour > 0 && !state.keepPour) state.pour = Math.max(0, state.pour - dt);
  if (state.pour > 0 && Math.random() < dt * 40) {
    const p = spoutPoint(state);
    droplets(p.x - 4, p.y + 4, 1);
  }
  if (state.mouse.down && bed && bed.crop && !isReady(bed.crop)) {
    state.holdT += dt;
    if (state.holdT >= 0.2) {
      state.holdT = 0;
      if (state.selected === bed.i) waterBed(state, bed);
    }
  } else {
    state.holdT = 0;
  }
  for (const b of state.beds) {
    if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 1.6);
  }
  return reachedGoal(state);
}
