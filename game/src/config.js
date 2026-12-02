// config.js - every fixed number and colour of HIKARI GARDEN lives here.
//
// TUNING NOTES (a full run is ~8-10 minutes: 21 days, ~25 s of clock per day + the player's actions):
//  - start 40 coins + 6 seeds (2 radish, 2 tomato, 1 pumpkin, 1 strawberry); goal 500 coins by day 21.
//  - seed prices radish 4 / tomato 10 / pumpkin 14 / strawberry 9; sell 12 / 35 / 60 / 28.
//  - a flood of one crop sells cheaper (-8% per recent sale, floor 40%, 3 sales forgotten per morning), so
//    spamming radishes stops paying after a few days and the player must mix crops and time the seasons.
//    Rough budget: a careful player reaches 500 around day 17-21; a sloppy one ends near 300-400.
//  - rain falls on 2 days per season; a bed watered in full stays damp the next day (needs half water).
//  - unwatered crops stall but never die: the cost of neglect is lost time, not lost seeds.

export const W = 1280;
export const H = 720;

export const DAYS_PER_SEASON = 7;
export const LAST_DAY = 21; // the end of Autumn: the festival day
export const GOAL = 500;
export const DAY_SECONDS = 25; // clock from morning to dusk; the day never auto-advances
export const CAN_MAX = 10;
export const START_COINS = 40;
export const START_SEEDS = { radish: 2, tomato: 2, pumpkin: 1, strawberry: 1 };
export const GOLDEN_ODDS = 12; // 1 in 12 plantings
export const GOLDEN_MULT = 5;
export const SATURATION_STEP = 0.08; // each recent sale of a crop makes the next one 8% cheaper...
export const SATURATION_FLOOR = 0.4; // ...down to 40%...
export const SATURATION_RECOVER = 3; // ...and the market forgets 3 sales every morning

export const FONT = '"Trebuchet MS", "Gill Sans", "Segoe UI", Verdana, sans-serif';

export const PAL = {
  ink: '#3a2616',
  cream: '#fbf1d6',
  creamEdge: '#e7d3a1',
  stitch: '#c9a56a',
  wood: '#a8743f',
  woodDark: '#6e4521',
  woodLight: '#c9935a',
  soil: '#6b4428',
  soilDark: '#4a2e1b',
  leaf: '#5fa04e',
  leafDark: '#3d7a3a',
  leafLight: '#86c167',
  coin: '#f2b632',
  coinDark: '#b57a12',
  water: '#5aa9d6',
  waterDark: '#2f78a8',
  tomato: '#d8402f',
  pumpkin: '#e8892a',
  strawberry: '#d92d4a',
  radish: '#e0476a',
  gold: '#ffd24a',
  path: '#dcc594',
  pathDark: '#c9ae78',
  stone: '#a7a398',
  stoneDark: '#7d796f',
};

export const SEASONS = [
  { id: 'spring', name: 'Spring', favour: 'Greens grow twice as fast', accent: '#8ccf6a', sky: ['#bfe6f5', '#eaf7e4'], grass: '#7fbf5a', grass2: '#6fb04d', hill: '#9ccf86', flower: ['#ffffff', '#ffd1e0', '#fff3a0'] },
  { id: 'summer', name: 'Summer', favour: 'Fruit pays double', accent: '#f6c445', sky: ['#7fd0f0', '#d9f2f7'], grass: '#6fb83f', grass2: '#5fa634', hill: '#7cc352', flower: ['#ffe14a', '#ff8a5c', '#ffffff'] },
  { id: 'autumn', name: 'Autumn', favour: 'Roots and gourds pay double', accent: '#e8893a', sky: ['#f6d7a0', '#fbeed3'], grass: '#b3b45a', grass2: '#a2a64c', hill: '#cc9d58', flower: ['#e0732a', '#c9482c', '#f3b63a'] },
  { id: 'winter', name: 'Winter', favour: 'Only hardy crops grow', accent: '#9cc7e8', sky: ['#cfdcec', '#f1f5fa'], grass: '#dfe9ee', grass2: '#cfdde5', hill: '#e8eff5', flower: ['#ffffff', '#cfe3f5', '#ffffff'] },
];

// 8 beds: two rows of four, centred in the walled garden
export const BEDS = { cols: 4, rows: 2, x0: 250, y0: 132, w: 190, h: 164, gapX: 40, gapY: 30 };
export const GARDEN = { x: 30, y: 96, w: 1220, h: 440 };
export const WELL = { x: 130, y: 318, r: 46 };
