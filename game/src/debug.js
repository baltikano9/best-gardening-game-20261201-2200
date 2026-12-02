// debug.js - window.__garden: a staging hook for tests and screenshots, plus the ?shot= URL presets.
//   ?shot=grow     beds at several growth stages, summer day 3, can in hand
//   ?shot=water    pouring on a bed, droplets flying, rain forecast on the calendar
//   ?shot=harvest  autumn, several ripe crops, a full harvest basket, about 320 coins
import { CROPS, CROP_ORDER } from './crops.js';
import { DAYS_PER_SEASON, SEASONS } from './config.js';
import { seasonIndex, dayInSeason } from './garden.js';

const MIXED = [
  ['tomato', 0.8],
  ['radish', 1],
  ['pumpkin', 0.5],
  ['strawberry', 0.7],
  ['tomato', 1],
  ['pumpkin', 0.2],
  ['strawberry', 0.4],
  ['radish', 0],
];
const READY = ['radish', 'tomato', 'pumpkin', 'strawberry', 'tomato', 'pumpkin', 'radish', 'strawberry'];

export function installDebug(state, search) {
  const refreshWeather = () => {
    state.raining = !!state.rain[state.day - 1];
  };
  const api = {
    state,
    setSeason(s) {
      const i = SEASONS.findIndex((x) => x.id === s);
      if (i < 0) return false;
      state.day = i * DAYS_PER_SEASON + dayInSeason(state.day);
      refreshWeather();
      return true;
    },
    setDay(n) {
      const d = Math.max(1, Math.min(DAYS_PER_SEASON, Math.round(n)));
      state.day = seasonIndex(state.day) * DAYS_PER_SEASON + d;
      refreshWeather();
      return state.day;
    },
    setCoins(c) {
      state.coins = Math.max(0, Math.round(c));
      return state.coins;
    },
    // 'mixed' (a spread of stages), 'ready' (all ripe), 'empty', or a stage number 0-4
    fillBeds(stage = 'mixed') {
      state.beds.forEach((bed, i) => {
        if (stage === 'empty') {
          bed.crop = null;
          return;
        }
        let type;
        let ratio;
        if (stage === 'mixed') [type, ratio] = MIXED[i % MIXED.length];
        else if (stage === 'ready') {
          type = READY[i % READY.length];
          ratio = 1;
        } else {
          type = CROP_ORDER[i % 4];
          ratio = [0, 0.2, 0.5, 0.8, 1][Math.max(0, Math.min(4, Number(stage) || 0))];
        }
        const c = CROPS[type];
        bed.crop = { type, age: Math.round(ratio * c.grow * 2) / 2, golden: stage === 'ready' && i === 5 };
        if (ratio > 0 && ratio < 1 && c.grow * ratio < 1) bed.crop.age = 1;
        bed.damp = i % 3 === 0;
        bed.water = 0;
      });
      return state.beds.length;
    },
    give(items = {}) {
      for (const [k, v] of Object.entries(items.seeds || {})) if (k in state.seeds) state.seeds[k] += v;
      for (const [k, v] of Object.entries(items.harvest || {})) if (k in state.harvested) state.harvested[k] += v;
      return { seeds: state.seeds, harvest: state.harvested };
    },
  };
  window.__garden = api;

  const shot = new URLSearchParams(search || '').get('shot');
  if (!shot) return api;
  state.mode = 'play';
  state.clock = 7;
  state.can.water = 8;
  api.setSeason('summer');
  api.setDay(3);
  api.fillBeds('mixed');
  api.setCoins(128);
  state.seeds = { radish: 2, tomato: 1, pumpkin: 1, strawberry: 3 };
  state.harvested = { radish: 6, tomato: 3, pumpkin: 0, strawberry: 4 };
  state.earnedToday = 38;
  state.mouse.x = 905;
  state.mouse.y = 312;
  state.selected = 4;
  state.beds[0].water = 1;
  state.beds[3].damp = true;
  state.beds[6].water = 1;
  if (shot === 'water') {
    state.rain[state.day - 1] = false;
    state.rain[state.day] = true; // tomorrow
    state.rain[state.day + 1] = true; // the day after
    state.selected = 5;
    state.mouse.x = 585;
    state.mouse.y = 395;
    state.beds[5].water = 0;
    state.pour = 1e6;
    state.keepPour = true;
    state.clock = 11;
  } else if (shot === 'harvest') {
    api.setSeason('autumn');
    api.setDay(5);
    api.fillBeds('ready');
    api.setCoins(320);
    state.harvested = { radish: 14, tomato: 9, pumpkin: 6, strawberry: 11 };
    state.sold = { radish: 3, tomato: 1, pumpkin: 0, strawberry: 2 };
    state.earnedToday = 86;
    state.seeds = { radish: 3, tomato: 2, pumpkin: 4, strawberry: 1 };
    state.selected = 2;
    state.clock = 14;
    state.rain[state.day - 1] = false;
    state.rain[state.day + 1] = true;
  } else {
    state.rain[state.day - 1] = false;
    state.rain[state.day + 1] = true;
  }
  return api;
}
