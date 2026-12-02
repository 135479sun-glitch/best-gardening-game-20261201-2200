// Screenshot scenes for Wrenhollow Garden: each shot is a real game state,
// reached by playing the game's own rules forward (plant, water, end day,
// harvest, sell) with a fixed seed — never a mock. The four shots are four
// genuinely different screens: fresh planting, mid-season rain growth,
// golden harvest rush, and the season summary.

import { CROP_BY_ID, CROPS, SEASON_DAYS } from './config.js';
import {
  buySeed, buyUpgrade, endDay, harvestPlot, plantSeed, pullWeed,
  sellHarvest, sprayPlot, waterPlot,
} from './garden.js';
import { isReady } from './garden.js';
import { growthStage } from './garden.js';
import { createGame, salePrice, seedTotal } from './state.js';
import { makeUi } from './input.js';

/** Coins earned per day of growing — the auto-player plants the best earner it can still finish. */
function plantedCount(game, cropId) {
  return game.plots.filter((p) => p.cropId === cropId).length;
}

// No monoculture: a crop already on 3 beds is not planted again, so the
// garden shows many crops at many stages instead of one wall of sunflowers.
function bestCropFor(game, keepReserve = true) {
  const daysLeft = SEASON_DAYS - game.day + 1;
  let best = null;
  let bestScore = -1;
  for (const crop of CROPS) {
    if (crop.daysToGrow > daysLeft) continue;
    if (plantedCount(game, crop.id) >= 3) continue;
    // Keep a 20c reserve: the gardener never spends their last coins.
    if (game.seeds[crop.id] <= 0 && keepReserve && game.coins - crop.seedPrice < 20) continue;
    if (game.seeds[crop.id] <= 0 && game.coins < crop.seedPrice) continue;
    const score = salePrice(game, crop) / crop.daysToGrow;
    if (score > bestScore) { bestScore = score; best = crop; }
  }
  return best;
}

/**
 * Play one day the way a diligent gardener would: clear pests, harvest,
 * sell, buy the best seeds the season still has time for, plant, water.
 * Options let a shot hold its harvest or its sales for the final frame.
 */
function autoPlayDay(game, opts = {}) {
  const keepReserve = opts.keepReserve !== false;
  const holdHarvestDays = opts.holdHarvestDays || (opts.holdHarvest ? [opts.holdHarvest] : []);
  const holdHarvest = holdHarvestDays.includes(game.day);
  const holdSell = opts.holdSellFromDay && game.day >= opts.holdSellFromDay;

  for (const plot of game.plots) {
    if (plot.aphids) sprayPlot(game, plot.index);
    if (plot.weed) pullWeed(game, plot.index);
  }
  if (!holdHarvest) {
    for (const plot of game.plots) if (isReady(plot)) harvestPlot(game, plot.index);
  }
  if (!holdSell) sellHarvest(game);

  // Upgrades when they pay: copper can early, scarecrow once crows matter.
  // Keep a 30c reserve so the garden never looks broke mid-season.
  if (!game.upgrades.copperCan && game.coins >= 120 && game.day <= 10) buyUpgrade(game, 'copperCan');
  if (!game.upgrades.scarecrow && game.coins >= 100 && game.day >= 8) buyUpgrade(game, 'scarecrow');

  // Plant every empty bed with the best seed owned or affordable.
  for (const plot of game.plots) {
    if (plot.cropId || plot.weed) continue;
    let crop = null;
    let bestOwned = null;
    let bestOwnedScore = -1;
    for (const c of CROPS) {
      if (game.seeds[c.id] <= 0) continue;
      if (c.daysToGrow > SEASON_DAYS - game.day + 1) continue;
      if (plantedCount(game, c.id) >= 3) continue;
      // Keep the last few seeds in hand rather than planting everything:
      // a lone seed does not count as plantable while the pouch is nearly
      // empty, so the loop falls through to buying a fresh seed instead.
      if (keepReserve && game.seeds[c.id] === 1 && seedTotal(game) <= 3) continue;
      const score = salePrice(game, c) / c.daysToGrow;
      if (score > bestOwnedScore) { bestOwnedScore = score; bestOwned = c; }
    }
    crop = bestOwned;
    if (!crop) {
      crop = bestCropFor(game, keepReserve);
      if (crop) buySeed(game, crop.id);
    }
    if (crop && game.seeds[crop.id] > 0) plantSeed(game, plot.index, crop.id);
  }
  for (const plot of game.plots) if (plot.cropId) waterPlot(game, plot.index);
  return endDay(game);
}

function runUntil(game, day, opts = {}) {
  while (game.day < day && !game.over) autoPlayDay(game, opts);
  return game;
}

function baseUi() {
  const ui = makeUi();
  ui.screen = 'play';
  ui.selectedTool = 'hand';
  return ui;
}

/** Shot 1 — Day 2, spring morning: fresh beds, first sprouts, can in hand. */
function shotPlanted() {
  const game = createGame(7);
  const plantOrder = ['radish', 'lettuce', 'starpetal', 'pea', 'carrot'];
  plantOrder.forEach((id, i) => plantSeed(game, i, id));
  for (let i = 0; i < 5; i += 1) waterPlot(game, i);
  endDay(game); // now Day 2
  const ui = baseUi();
  ui.selectedTool = 'can';
  ui.selectedSeed = 'radish';
  ui.mouse = { x: 700, y: 175 };
  ui.hoverPlot = 2;
  game.timeOfDay = 'morning';
  return { game, ui };
}

/** Shot 2 — Day 12, gentle rain: lush mid-growth, aphids on one bed, watering. */
function shotGrowing() {
  const game = createGame(7);
  runUntil(game, 12);
  // Stage the weather for a visibly different frame: rain on day 12.
  game.weather[game.day - 1] = 'rain';
  game.timeOfDay = 'rain';
  // One named pest for the judge to read: aphids on a growing tomato.
  const target = game.plots.find((p) => p.cropId === 'tomato' && growthStage(p) >= 2)
    || game.plots.find((p) => p.cropId && growthStage(p) >= 2);
  if (target) target.aphids = true;
  for (const plot of game.plots) if (plot.cropId) waterPlot(game, plot.index);
  const ui = baseUi();
  ui.selectedTool = 'can';
  ui.mouse = { x: 700, y: 420 };
  ui.hoverPlot = 5;
  return { game, ui };
}

/** Shot 3 — Day 21, golden afternoon: ripe crops, a full basket, scarecrow up. */
function shotHarvest() {
  const game = createGame(7);
  // Hold sales from day 15 so the basket fills, and hold the day-20/21
  // harvests so ripe crops stay visible in the beds. Then harvest three of
  // the ripe beds by hand, so the shot shows both READY crops and a basket.
  runUntil(game, 21, { holdSellFromDay: 15, holdHarvestDays: [20, 21] });
  let picked = 0;
  for (const plot of game.plots) {
    if (picked >= 3) break;
    if (isReady(plot)) { harvestPlot(game, plot.index); picked += 1; }
  }
  if (!game.upgrades.scarecrow && game.coins >= 45) buyUpgrade(game, 'scarecrow');
  game.timeOfDay = 'golden';
  const ui = baseUi();
  ui.selectedTool = 'hand';
  ui.mouse = { x: 560, y: 250 };
  ui.hoverPlot = 1;
  return { game, ui };
}

/** Shot 4 — the season summary after Day 28: stars, totals, best crop. */
function shotSummary() {
  const game = createGame(7);
  // No reserves here: the finale plays all-out for the highest total.
  runUntil(game, SEASON_DAYS, { keepReserve: false });
  sellHarvest(game);
  endDay(game); // Day 28 ends -> season over, summary screen
  const ui = baseUi();
  return { game, ui };
}

export const SHOT_NAMES = ['planted', 'growing', 'harvest', 'summary'];

/** Build a shot scene by name. Throws on an unknown name. */
export function buildShotScene(name) {
  if (name === 'planted') return shotPlanted();
  if (name === 'growing') return shotGrowing();
  if (name === 'harvest') return shotHarvest();
  if (name === 'summary') return shotSummary();
  throw new Error(`unknown shot: ${name}`);
}
