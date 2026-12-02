// Game state for Wrenhollow Garden: one plain object, created fresh by
// createGame(seed), holding the season, the 8 beds, the seed and harvest
// ledgers, the shop upgrades and the running totals the summary reads.
// No logic lives here — garden.js acts on this shape.

import {
  CROPS, MOISTURE_START, PLOT_COUNT, SEASON_DAYS, START_COINS, START_SEEDS,
} from './config.js';
import { makeRng, pick } from './rng.js';

// Weather table weights for a seeded season forecast.
const WEATHER_TABLE = [
  ['sun', 45], ['cloud', 20], ['rain', 20], ['heat', 8], ['storm', 7],
];

function rollWeather(rng) {
  let roll = rng() * 100;
  for (const [kind, weight] of WEATHER_TABLE) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return 'sun';
}

export function makePlot(index) {
  return {
    index,
    cropId: null,      // CROPS id once planted
    grown: 0,          // days of growth banked
    moisture: MOISTURE_START,
    weed: false,
    aphids: false,
    readyAt: null,
  };
}

export function createGame(seed = 7) {
  const rng = makeRng(seed);
  // A fixed 28-day forecast, rolled once from the seed, shown on the calendar.
  const weather = [];
  for (let day = 1; day <= SEASON_DAYS; day += 1) weather.push(rollWeather(rng));
  // The Fair Favourite: one crop pays +50% all season. The choice between
  // planting it and planting fast cash is the season's central decision.
  const favourite = pick(rng, CROPS).id;

  const seeds = {};
  const harvest = {};
  const sold = {};
  for (const crop of CROPS) {
    seeds[crop.id] = START_SEEDS[crop.id] || 0;
    harvest[crop.id] = 0;
    sold[crop.id] = 0;
  }

  return {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    coinsEarned: 0,      // lifetime sales, for the summary
    coinsSpent: 0,
    weather,
    favourite,
    plots: Array.from({ length: PLOT_COUNT }, (_, i) => makePlot(i)),
    seeds,
    harvest,
    sold,
    upgrades: { copperCan: false, scarecrow: false },
    compost: 0,
    stats: {
      planted: 0, watered: 0, harvested: 0, soldCount: 0,
      aphidsCleared: 0, weedsPulled: 0, crowsLost: 0, slugsLost: 0,
      bestCrop: null, bestCropCount: 0,
    },
    events: [],           // named overnight events, newest first
    over: false,          // season finished
    stars: 0,
    timeOfDay: 'morning', // morning | golden | rain — tints the scene
  };
}

/** Total seeds held across all 12 crops. */
export function seedTotal(game) {
  return Object.values(game.seeds).reduce((a, b) => a + b, 0);
}

/** Total harvested crops held across all 12 crops. */
export function harvestTotal(game) {
  return Object.values(game.harvest).reduce((a, b) => a + b, 0);
}

/** Sale price of one crop, with the Fair Favourite bonus applied. */
export function salePrice(game, crop) {
  const base = crop.sellPrice;
  return game.favourite === crop.id ? Math.round(base * 1.5) : base;
}
