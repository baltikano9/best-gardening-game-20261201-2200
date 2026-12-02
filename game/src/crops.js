// crops.js - the four crops, their growth stages, season bonuses and the golden sprout.
import { GOLDEN_ODDS } from './config.js';

export const CROP_ORDER = ['radish', 'tomato', 'pumpkin', 'strawberry'];

// grow = days of proper watering to ripen; water = units a thirsty bed needs per day;
// price = sell value; seed = seed price; hardy crops keep growing in Winter.
export const CROPS = {
  radish: { id: 'radish', name: 'Radish', key: '1', grow: 2, water: 1, price: 12, seed: 4, family: 'greens', hardy: true, color: '#e0476a', stages: ['Seed', 'Sprout', 'Leafy', 'Budding', 'Ready'] },
  tomato: { id: 'tomato', name: 'Tomato', key: '2', grow: 4, water: 2, price: 35, seed: 10, family: 'fruit', hardy: false, color: '#d8402f', stages: ['Seed', 'Sprout', 'Vines', 'Fruit', 'Ripe'] },
  pumpkin: { id: 'pumpkin', name: 'Pumpkin', key: '3', grow: 6, water: 1, price: 60, seed: 14, family: 'roots', hardy: true, color: '#e8892a', stages: ['Seed', 'Sprout', 'Vines', 'Flower', 'Ripe'] },
  strawberry: { id: 'strawberry', name: 'Strawberry', key: '4', grow: 3, water: 2, price: 28, seed: 9, family: 'berries', hardy: false, color: '#d92d4a', stages: ['Seed', 'Sprout', 'Leaves', 'Flower', 'Ripe'] },
};

export function newCrop(type) {
  return { type, age: 0, golden: Math.random() * GOLDEN_ODDS < 1 };
}

export function progress(crop) {
  return Math.min(1, crop.age / CROPS[crop.type].grow);
}

export function isReady(crop) {
  return crop.age >= CROPS[crop.type].grow;
}

// 0 seed, 1 sprout, 2 growing, 3 flowering / fruiting, 4 ready
export function stageOf(crop) {
  const p = progress(crop);
  if (p >= 1) return 4;
  if (p >= 0.66) return 3;
  if (p >= 0.34) return 2;
  if (crop.age > 0) return 1;
  return 0;
}

export function stageName(crop) {
  return CROPS[crop.type].stages[stageOf(crop)];
}

// How many growing days a properly watered crop gains today in this season.
export function growthRate(type, seasonId) {
  const c = CROPS[type];
  if (seasonId === 'winter') return c.hardy ? 1 : 0;
  if (seasonId === 'spring' && c.family === 'greens') return 2;
  return 1;
}

// Price multiplier a season gives a crop family (before the golden bonus and market saturation).
export function seasonPriceMult(type, seasonId) {
  const f = CROPS[type].family;
  if (seasonId === 'summer' && f === 'fruit') return 2;
  if (seasonId === 'autumn' && f === 'roots') return 2;
  return 1;
}
