// The rules of Wrenhollow Garden: planting, watering, harvesting, pests,
// weather and the overnight step. Every action returns { ok, message } so
// the UI can toast exactly what happened, and endDay() is the one place
// where days pass, crops grow and the named overnight events strike.

import {
  CROP_BY_ID, CROPS, COPPER_CAN_ADD, MOISTURE_START, SEASON_DAYS,
  WATER_CAN_ADD, WEATHER_MOISTURE, WEED_CHANCE_PER_DAWN, WEED_DRAIN,
  APHID_CHANCE_PER_DAWN, CROW_CHANCE_PER_DAWN, SLUG_CHANCE_PER_DAWN,
  UPGRADES, GOAL_COINS, STAR_LINES,
} from './config.js';
import { chance, pick } from './rng.js';
import { salePrice } from './state.js';

/** Growth stage 0..4 from grown days against the crop's days to grow. */
export function growthStage(plot) {
  if (!plot.cropId) return 0;
  const crop = CROP_BY_ID[plot.cropId];
  const frac = Math.min(1, plot.grown / crop.daysToGrow);
  return Math.min(4, Math.floor(frac * 5));
}

export function isReady(plot) {
  if (!plot.cropId) return false;
  return plot.grown >= CROP_BY_ID[plot.cropId].daysToGrow;
}

/** Days still to grow, 0 when ready. */
export function daysLeft(plot) {
  if (!plot.cropId) return 0;
  return Math.max(0, CROP_BY_ID[plot.cropId].daysToGrow - plot.grown);
}

function note(game, text) {
  game.events.unshift(text);
  if (game.events.length > 6) game.events.length = 6;
}

export function plantSeed(game, plotIndex, cropId) {
  const plot = game.plots[plotIndex];
  const crop = CROP_BY_ID[cropId];
  if (!crop) return { ok: false, message: 'No such seed.' };
  if (plot.cropId) return { ok: false, message: 'That bed is already planted.' };
  if (plot.weed) return { ok: false, message: 'Pull the weed first (Hand).' };
  if (game.seeds[cropId] <= 0) return { ok: false, message: `No ${crop.name} seeds — buy some!` };
  game.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.grown = 0;
  plot.aphids = false;
  game.stats.planted += 1;
  return { ok: true, message: `Planted ${crop.name}.` };
}

export function waterPlot(game, plotIndex) {
  const plot = game.plots[plotIndex];
  const add = game.upgrades.copperCan ? COPPER_CAN_ADD : WATER_CAN_ADD;
  const before = plot.moisture;
  plot.moisture = Math.min(100, plot.moisture + add);
  game.stats.watered += 1;
  if (plot.moisture === before) return { ok: true, message: 'Already soaked!' };
  return { ok: true, message: `Watered +${plot.moisture - before}. Soil is damp.` };
}

export function harvestPlot(game, plotIndex) {
  const plot = game.plots[plotIndex];
  if (!plot.cropId) return { ok: false, message: 'Nothing planted here.' };
  if (!isReady(plot)) {
    const crop = CROP_BY_ID[plot.cropId];
    return { ok: false, message: `${crop.name} needs ${daysLeft(plot)} more day${daysLeft(plot) === 1 ? '' : 's'}.` };
  }
  const crop = CROP_BY_ID[plot.cropId];
  game.harvest[crop.id] += 1;
  game.stats.harvested += 1;
  if (game.harvest[crop.id] > game.stats.bestCropCount) {
    game.stats.bestCropCount = game.harvest[crop.id];
    game.stats.bestCrop = crop.id;
  }
  plot.cropId = null;
  plot.grown = 0;
  plot.aphids = false;
  return { ok: true, message: `Harvested ${crop.name}!`, cropId: crop.id };
}

export function sprayPlot(game, plotIndex) {
  const plot = game.plots[plotIndex];
  if (!plot.aphids) return { ok: false, message: 'No aphids on this bed.' };
  plot.aphids = false;
  game.stats.aphidsCleared += 1;
  return { ok: true, message: 'Aphids sprayed off. Growth resumes.' };
}

export function pullWeed(game, plotIndex) {
  const plot = game.plots[plotIndex];
  if (!plot.weed) return { ok: false, message: 'No weed here.' };
  plot.weed = false;
  game.stats.weedsPulled += 1;
  return { ok: true, message: 'Weed pulled out.' };
}

export function shovelPlot(game, plotIndex) {
  const plot = game.plots[plotIndex];
  if (plot.weed) return pullWeed(game, plotIndex);
  if (!plot.cropId) return { ok: false, message: 'Nothing to dig up.' };
  const crop = CROP_BY_ID[plot.cropId];
  plot.cropId = null;
  plot.grown = 0;
  plot.aphids = false;
  return { ok: true, message: `Dug up the ${crop.name}. Bed is clear.` };
}

export function applyCompost(game, plotIndex) {
  const plot = game.plots[plotIndex];
  if (game.compost <= 0) return { ok: false, message: 'No compost bags — buy one in the shop.' };
  if (!plot.cropId) return { ok: false, message: 'Compost needs a planted crop.' };
  if (isReady(plot)) return { ok: false, message: 'That crop is already ripe.' };
  game.compost -= 1;
  plot.grown = Math.min(CROP_BY_ID[plot.cropId].daysToGrow, plot.grown + 1);
  return { ok: true, message: 'Compost worked! +1 day of growth.' };
}

export function buySeed(game, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (game.coins < crop.seedPrice) return { ok: false, message: `Need ${crop.seedPrice}c for ${crop.name} seeds.` };
  game.coins -= crop.seedPrice;
  game.coinsSpent += crop.seedPrice;
  game.seeds[cropId] += 1;
  return { ok: true, message: `Bought 1 ${crop.name} seed.` };
}

export function buyUpgrade(game, upgradeId) {
  const up = UPGRADES.find((u) => u.id === upgradeId);
  if (!up) return { ok: false, message: 'No such upgrade.' };
  if (upgradeId === 'compost') {
    if (game.coins < up.price) return { ok: false, message: `Need ${up.price}c for a compost bag.` };
    game.coins -= up.price;
    game.coinsSpent += up.price;
    game.compost += 1;
    return { ok: true, message: 'Bought 1 compost bag. Click a planted bed to use it.' };
  }
  if (game.upgrades[upgradeId]) return { ok: false, message: `You already own the ${up.name}.` };
  if (game.coins < up.price) return { ok: false, message: `Need ${up.price}c for the ${up.name}.` };
  game.coins -= up.price;
  game.coinsSpent += up.price;
  game.upgrades[upgradeId] = true;
  return { ok: true, message: `Bought the ${up.name}! ${up.blurb}` };
}

/** Sell the whole harvest ledger. Returns the coins earned. */
export function sellHarvest(game) {
  let earned = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = game.harvest[crop.id];
    if (n <= 0) continue;
    earned += n * salePrice(game, crop);
    game.sold[crop.id] += n;
    game.harvest[crop.id] = 0;
    count += n;
  }
  if (count === 0) return { ok: false, message: 'Harvest basket is empty.' };
  game.coins += earned;
  game.coinsEarned += earned;
  game.stats.soldCount += count;
  const fav = game.favourite ? ` (incl. ${CROP_BY_ID[game.favourite].name} bonus)` : '';
  return { ok: true, message: `Sold ${count} crops for ${earned}c${fav}.`, earned };
}

function overnightPests(game, rng) {
  const rngFn = game.rng || rng;
  // Aphids: one random growing crop stops growing until sprayed.
  if (chance(rngFn, APHID_CHANCE_PER_DAWN)) {
    const growing = game.plots.filter((p) => p.cropId && !isReady(p) && !p.aphids);
    if (growing.length > 0) {
      const plot = pick(rngFn, growing);
      plot.aphids = true;
      note(game, `APHIDS on Bed ${plot.index + 1} (${CROP_BY_ID[plot.cropId].name}) — spray or it won't grow!`);
    }
  }
  // Slugs: eat one young sprout overnight.
  if (chance(rngFn, SLUG_CHANCE_PER_DAWN)) {
    const sprouts = game.plots.filter((p) => p.cropId && growthStage(p) <= 1);
    if (sprouts.length > 0) {
      const plot = pick(rngFn, sprouts);
      const crop = CROP_BY_ID[plot.cropId];
      plot.cropId = null;
      plot.grown = 0;
      game.stats.slugsLost += 1;
      note(game, `A SLUG ate your young ${crop.name} on Bed ${plot.index + 1} overnight.`);
    }
  }
  // Crows: steal one ripe crop, unless the scarecrow stands guard.
  if (!game.upgrades.scarecrow && chance(rngFn, CROW_CHANCE_PER_DAWN)) {
    const ripe = game.plots.filter((p) => isReady(p));
    if (ripe.length > 0) {
      const plot = pick(rngFn, ripe);
      const crop = CROP_BY_ID[plot.cropId];
      plot.cropId = null;
      plot.grown = 0;
      game.stats.crowsLost += 1;
      note(game, `A CROW stole your ripe ${crop.name} from Bed ${plot.index + 1}! A scarecrow would stop them.`);
    }
  }
  // Weeds: one empty bed sprouts a weed that drinks 15 water a day.
  if (chance(rngFn, WEED_CHANCE_PER_DAWN)) {
    const empty = game.plots.filter((p) => !p.cropId && !p.weed);
    if (empty.length > 0) {
      const plot = pick(rngFn, empty);
      plot.weed = true;
      note(game, `A WEED sprouted on Bed ${plot.index + 1} — pull it before it drinks the soil dry.`);
    }
  }
}

/**
 * End the day: crops grow where the soil is wet enough, tomorrow's weather
 * moves the moisture, pests strike, and the calendar turns. On day 28 the
 * season ends and the summary is scored.
 */
export function endDay(game) {
  if (game.over) return { ok: false, message: 'The season is over.' };
  const todayWeather = game.weather[game.day - 1];
  const tomorrowWeather = game.day < SEASON_DAYS ? game.weather[game.day] : null;
  let grew = 0;
  let thirsty = 0;
  for (const plot of game.plots) {
    if (!plot.cropId) continue;
    const crop = CROP_BY_ID[plot.cropId];
    if (plot.aphids) { thirsty += 1; continue; }
    if (plot.moisture >= crop.thirst) {
      plot.grown = Math.min(crop.daysToGrow, plot.grown + 1);
      grew += 1;
    } else {
      thirsty += 1;
    }
  }
  // Overnight moisture moves with tomorrow's weather (rain waters for free).
  for (const plot of game.plots) {
    let delta = tomorrowWeather ? WEATHER_MOISTURE[tomorrowWeather] : -12;
    if (plot.weed) delta -= WEED_DRAIN;
    plot.moisture = Math.max(0, Math.min(100, plot.moisture + delta));
  }
  const dayName = `Day ${game.day}`;
  if (tomorrowWeather === 'rain' || tomorrowWeather === 'storm') {
    note(game, `${dayName} ended: rain watered every bed (+45) overnight.`);
  } else if (tomorrowWeather === 'heat') {
    note(game, `${dayName} ended: a HEATWAVE is coming — water well, soil dries fast (-40).`);
  } else if (tomorrowWeather === 'storm') {
    note(game, `${dayName} ended: a SPRING STORM is coming.`);
  }
  if (grew > 0) note(game, `${grew} crop${grew === 1 ? '' : 's'} grew overnight.`);
  if (thirsty > 0) note(game, `${thirsty} crop${thirsty === 1 ? '' : 's'} stayed thirsty — no growth. Water them!`);

  overnightPests(game, game.rng);

  game.day += 1;
  if (game.day > SEASON_DAYS) {
    game.over = true;
    game.stars = STAR_LINES.filter((line) => game.coins >= line).length;
    note(game, `Season over! ${game.coins}c banked — ${game.stars} star${game.stars === 1 ? '' : 's'} at the fair.`);
    return { ok: true, message: 'The season is over — see your fair summary!', seasonOver: true };
  }
  const w = game.weather[game.day - 1];
  game.timeOfDay = w === 'rain' || w === 'storm' ? 'rain' : (game.day >= 20 ? 'golden' : 'morning');
  return { ok: true, message: `Day ${game.day} of ${SEASON_DAYS} — ${w === 'sun' ? 'Sunny' : w === 'cloud' ? 'Cloudy' : w === 'rain' ? 'Gentle Rain' : w === 'heat' ? 'Heatwave!' : 'Spring Storm!'}` };
}

/** Coins still needed to reach the fair goal. */
export function coinsToGoal(game) {
  return Math.max(0, GOAL_COINS - game.coins);
}
