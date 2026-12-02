// state.js - builds the one live game-state object (restart refills the same object in place).
import { CAN_MAX, START_COINS, START_SEEDS } from './config.js';
import { CROP_ORDER } from './crops.js';
import { makeBeds, makeForecast, startDay } from './garden.js';

function zeroes() {
  const o = {};
  for (const k of CROP_ORDER) o[k] = 0;
  return o;
}

export function createState() {
  const state = {
    mode: 'title', // title | play | paused | summary | win | lose
    t: 0,
    clock: 0,
    day: 1,
    coins: START_COINS,
    earnedToday: 0,
    totalEarned: 0,
    seeds: { ...START_SEEDS },
    harvested: zeroes(),
    sold: zeroes(),
    beds: makeBeds(),
    selected: 0,
    hover: -1,
    can: { water: CAN_MAX, max: CAN_MAX },
    pour: 0,
    keepPour: false,
    holdT: 0,
    mouse: { x: 760, y: 330, down: false },
    rain: makeForecast(),
    raining: false,
    muted: false,
    summary: null,
    plantings: 0,
    goldenFound: 0,
    harvests: 0,
    fade: 0,
  };
  startDay(state);
  return state;
}

// Instant restart: same object, fresh garden, straight into play.
export function resetState(state) {
  const muted = state.muted;
  Object.assign(state, createState(), { mode: 'play', muted });
}
