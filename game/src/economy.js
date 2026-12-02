// economy.js - coins, seed prices, sell values (season bonus, golden sprout, market saturation), win check.
import { GOAL, GOLDEN_MULT, SATURATION_FLOOR, SATURATION_STEP } from './config.js';
import { CROPS, seasonPriceMult } from './crops.js';
import { seasonOf } from './garden.js';

// Each extra sale of the same crop on the same day sells 6% cheaper (never below half).
export function saturation(state, type) {
  return Math.max(SATURATION_FLOOR, 1 - SATURATION_STEP * state.sold[type]);
}

// What one more `type` would fetch right now.
export function sellPrice(state, type, golden = false) {
  const season = seasonOf(state.day);
  const v = CROPS[type].price * seasonPriceMult(type, season.id) * saturation(state, type) * (golden ? GOLDEN_MULT : 1);
  return Math.max(1, Math.round(v));
}

export function earn(state, n) {
  state.coins += n;
  state.earnedToday += n;
  state.totalEarned += n;
}

export function spend(state, n) {
  if (state.coins < n) return false;
  state.coins -= n;
  return true;
}

export function canAffordSeed(state, type) {
  return state.seeds[type] > 0 || state.coins >= CROPS[type].seed;
}

export function reachedGoal(state) {
  return state.coins >= GOAL;
}
