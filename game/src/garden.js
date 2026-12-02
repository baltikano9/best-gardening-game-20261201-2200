// garden.js - the beds, soil moisture, the season calendar, rain forecast and the day-end growth pass.
import { BEDS, DAYS_PER_SEASON, SATURATION_RECOVER, SEASONS, LAST_DAY } from './config.js';
import { CROPS, growthRate, isReady } from './crops.js';

export function makeBeds() {
  const beds = [];
  for (let r = 0; r < BEDS.rows; r++) {
    for (let c = 0; c < BEDS.cols; c++) {
      const x = BEDS.x0 + c * (BEDS.w + BEDS.gapX);
      const y = BEDS.y0 + r * (BEDS.h + BEDS.gapY);
      beds.push({ i: r * BEDS.cols + c, x, y, w: BEDS.w, h: BEDS.h, cx: x + BEDS.w / 2, crop: null, water: 0, damp: false, pop: 0, shake: 0 });
    }
  }
  return beds;
}

export function seasonIndex(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}
export function seasonOf(day) {
  return SEASONS[seasonIndex(day)];
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// Two rainy days per season, never on the first day of a season.
export function makeForecast() {
  const rain = new Array(DAYS_PER_SEASON * 4).fill(false);
  for (let s = 0; s < 4; s++) {
    const a = 2 + Math.floor(Math.random() * 6);
    let b = 2 + Math.floor(Math.random() * 6);
    while (b === a) b = 2 + Math.floor(Math.random() * 6);
    rain[s * DAYS_PER_SEASON + a - 1] = true;
    rain[s * DAYS_PER_SEASON + b - 1] = true;
  }
  return rain;
}

export function rainOn(state, day) {
  return !!state.rain[day - 1];
}

export function bedAt(state, x, y) {
  for (const b of state.beds) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  return null;
}

// Water a bed still needs today: a bed fully watered yesterday is damp and needs half (rounded down).
export function needToday(bed) {
  if (!bed.crop) return 0;
  const full = CROPS[bed.crop.type].water;
  return bed.damp ? Math.floor(full / 2) : full;
}

// Morning: reset the day clock and market, and let the rain (if any) water every bed for free.
export function startDay(state) {
  state.clock = 0;
  state.earnedToday = 0;
  for (const k of Object.keys(state.sold)) state.sold[k] = Math.max(0, state.sold[k] - SATURATION_RECOVER);
  state.raining = rainOn(state, state.day);
  for (const bed of state.beds) {
    bed.water = 0;
    if (state.raining && bed.crop) bed.water = CROPS[bed.crop.type].water;
  }
}

// Evening (key N): every bed that got enough water grows; the rest stall but never die.
export function endDay(state) {
  const season = seasonOf(state.day);
  let grew = 0;
  let stalled = 0;
  let ready = 0;
  const grewBeds = [];
  for (const bed of state.beds) {
    if (!bed.crop) {
      bed.damp = bed.damp && state.raining;
      continue;
    }
    const c = CROPS[bed.crop.type];
    const satisfied = bed.water >= needToday(bed);
    const fullyWatered = bed.water >= c.water;
    if (!isReady(bed.crop)) {
      const rate = growthRate(bed.crop.type, season.id);
      if (satisfied && rate > 0) {
        bed.crop.age = Math.min(c.grow, bed.crop.age + rate);
        bed.pop = 1;
        grew++;
        grewBeds.push(bed.i);
      } else {
        stalled++;
      }
    }
    if (isReady(bed.crop)) ready++;
    bed.damp = fullyWatered;
    bed.water = 0;
  }
  const nextDay = Math.min(state.day + 1, LAST_DAY + 1);
  return {
    day: state.day,
    earned: state.earnedToday,
    grew,
    stalled,
    ready,
    grewBeds,
    tomorrowRain: rainOn(state, nextDay),
    afterRain: rainOn(state, nextDay + 1),
    tomorrowSeason: seasonOf(nextDay).name,
    seasonChange: seasonOf(nextDay).id !== season.id,
  };
}
