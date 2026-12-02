// Input for Wrenhollow Garden: mouse clicks and keyboard, mapped onto the
// game's own actions. Hit-testing uses the geometry render.js exports, so
// what you see is what you can click. Every action toasts its result and
// plays its sound; a failed action buzzes instead of failing silently.

import { CROPS, PANEL_LEFT, PANEL_RIGHT, SEASON_DAYS, TOOLS, VIEW_H, VIEW_W } from './config.js';
import {
  applyCompost, buySeed, buyUpgrade, endDay, harvestPlot, plantSeed,
  pullWeed, sellHarvest, shovelPlot, sprayPlot, waterPlot,
} from './garden.js';
import {
  almanacRect, bedRect, compostRect, endDayRect, muteRect, playAgainRect,
  seedRowRect, sellRect, toolRect, upgradeRect,
} from './render.js';
import { createGame } from './state.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function makeUi() {
  return {
    screen: 'title', // title | play | almanac  (summary is game.over)
    selectedTool: 'hand',
    selectedSeed: null,
    compostMode: false,
    hoverPlot: -1,
    mouse: null,
    muted: false,
    toast: '',
    toastUntil: 0,
  };
}

function toast(ui, message) {
  ui.toast = message;
  ui.toastUntil = performance.now() + 2600;
}

function act(ui, audio, result, sounds) {
  toast(ui, result.message);
  if (!audio) return;
  if (result.ok && sounds) {
    if (sounds === 'plant') audio.plant();
    else if (sounds === 'water') audio.water();
    else if (sounds === 'harvest') { audio.harvest(); audio.coin(); }
    else if (sounds === 'coin') audio.coin();
    else if (sounds === 'chime') audio.chime();
    else if (sounds === 'dig') audio.dig();
    else if (sounds === 'spray') audio.spray();
  } else if (!result.ok) {
    audio.error();
  }
}

/** Apply the current tool (or compost) to one bed. */
function useToolOnBed(game, ui, audio, index) {
  const plot = game.plots[index];
  if (ui.compostMode) {
    const r = applyCompost(game, index);
    act(ui, audio, r, 'chime');
    ui.compostMode = false;
    return;
  }
  if (ui.selectedTool === 'can') {
    act(ui, audio, waterPlot(game, index), 'water');
  } else if (ui.selectedTool === 'spray') {
    act(ui, audio, sprayPlot(game, index), 'spray');
  } else if (ui.selectedTool === 'shovel') {
    act(ui, audio, shovelPlot(game, index), 'dig');
  } else {
    // hand: pull a weed, harvest a ripe crop, or plant the selected seed
    if (plot.weed) { act(ui, audio, pullWeed(game, index), 'dig'); return; }
    if (plot.cropId) { act(ui, audio, harvestPlot(game, index), 'harvest'); return; }
    if (ui.selectedSeed) { act(ui, audio, plantSeed(game, index, ui.selectedSeed), 'plant'); return; }
    toast(ui, 'Pick a seed first — click one in the seed shop.');
    if (audio) audio.error();
  }
}

function endTheDay(game, ui, audio) {
  const r = endDay(game);
  act(ui, audio, r, r.seasonOver ? 'chime' : 'chime');
  if (r.seasonOver && audio) audio.chime();
  ui.selectedSeed = null;
}

export function attachInput(canvas, gameRef, ui, audio) {
  // gameRef is { game } so a restart can swap the game object in place.
  const game = () => gameRef.game;

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toView(event);
    ui.mouse = p;
    ui.hoverPlot = -1;
    for (let i = 0; i < game().plots.length; i += 1) {
      if (inside(bedRect(i), p.x, p.y)) { ui.hoverPlot = i; break; }
    }
  });

  canvas.addEventListener('mouseleave', () => { ui.mouse = null; ui.hoverPlot = -1; });

  canvas.addEventListener('click', (event) => {
    const p = toView(event);
    const g = game();
    if (audio) { audio.ensure(); audio.startMusic(); }

    if (ui.screen === 'title') {
      ui.screen = 'play';
      toast(ui, 'Welcome to Wrenhollow! Plant a seed, water it, end the day.');
      return;
    }
    if (ui.screen === 'almanac') { ui.screen = 'play'; return; }
    if (g.over) {
      if (inside(playAgainRect(), p.x, p.y)) {
        gameRef.game = createGame((Date.now() % 100000) + 1);
        ui.screen = 'play';
        ui.selectedSeed = null;
        ui.selectedTool = 'hand';
        toast(ui, 'A new spring! Plant a seed, water it, end the day.');
      }
      return;
    }

    // toolbar: tools, compost, upgrades, mute, almanac, end day
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inside(toolRect(i), p.x, p.y)) {
        ui.selectedTool = TOOLS[i].id;
        ui.compostMode = false;
        toast(ui, `${TOOLS[i].name} in hand. ${TOOLS[i].blurb}`);
        return;
      }
    }
    if (inside(compostRect(), p.x, p.y)) {
      if (g.compost <= 0) { toast(ui, 'No compost bags — buy one in the toolbar (8c).'); if (audio) audio.error(); return; }
      ui.compostMode = !ui.compostMode;
      toast(ui, ui.compostMode ? 'Compost ready — click a planted bed to grow it +1 day.' : 'Compost put away.');
      return;
    }
    for (let i = 0; i < 2; i += 1) {
      if (inside(upgradeRect(i), p.x, p.y)) {
        const up = ['copperCan', 'scarecrow'][i];
        act(ui, audio, buyUpgrade(g, up), 'coin');
        return;
      }
    }
    if (inside(muteRect(), p.x, p.y)) {
      ui.muted = !ui.muted;
      if (audio) audio.setMuted(ui.muted);
      toast(ui, ui.muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (inside(almanacRect(), p.x, p.y)) { ui.screen = 'almanac'; return; }
    if (inside(endDayRect(), p.x, p.y)) { endTheDay(g, ui, audio); return; }

    // seed shop: row selects, "+" buys
    for (let i = 0; i < CROPS.length; i += 1) {
      const r = seedRowRect(i);
      if (!inside(r, p.x, p.y)) continue;
      const buy = { x: r.x + 138, y: r.y + 5, w: 46, h: 23 };
      if (inside(buy, p.x, p.y)) {
        act(ui, audio, buySeed(g, CROPS[i].id), 'coin');
      } else {
        ui.selectedSeed = CROPS[i].id;
        ui.selectedTool = 'hand';
        toast(ui, `${CROPS[i].name} selected — click an empty bed to plant it.`);
      }
      return;
    }

    // harvest ledger: sell all
    if (inside(sellRect(), p.x, p.y)) {
      act(ui, audio, sellHarvest(g), 'coin');
      return;
    }

    // beds
    for (let i = 0; i < g.plots.length; i += 1) {
      if (inside(bedRect(i), p.x, p.y)) { useToolOnBed(g, ui, audio, i); return; }
    }
  });

  const SEED_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
  window.addEventListener('keydown', (event) => {
    const g = game();
    if (event.repeat) return;
    const key = event.key;
    if (ui.screen === 'title' && (key === 'Enter' || key === ' ')) {
      ui.screen = 'play';
      if (audio) { audio.ensure(); audio.startMusic(); }
      return;
    }
    if (key === 'Escape' && ui.screen === 'almanac') { ui.screen = 'play'; return; }
    if (g.over && key === 'Enter') {
      gameRef.game = createGame((Date.now() % 100000) + 1);
      ui.screen = 'play';
      return;
    }
    if (ui.screen !== 'play' || g.over) return;
    if (key === ' ') { event.preventDefault(); endTheDay(g, ui, audio); return; }
    if (key === 'a' || key === 'A') { ui.screen = 'almanac'; return; }
    if (key === 'm' || key === 'M') {
      ui.muted = !ui.muted;
      if (audio) audio.setMuted(ui.muted);
      toast(ui, ui.muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (key === 's' || key === 'S') { act(ui, audio, sellHarvest(g), 'coin'); return; }
    if (key === 'e' || key === 'E') { ui.selectedTool = 'hand'; ui.compostMode = false; return; }
    if (key === 'w' || key === 'W') { ui.selectedTool = 'can'; ui.compostMode = false; return; }
    if (key === 'r' || key === 'R') { ui.selectedTool = 'spray'; ui.compostMode = false; return; }
    if (key === 't' || key === 'T') { ui.selectedTool = 'shovel'; ui.compostMode = false; return; }
    if (key === 'c' || key === 'C') {
      if (g.compost <= 0) { toast(ui, 'No compost bags — buy one in the toolbar (8c).'); return; }
      ui.compostMode = !ui.compostMode;
      return;
    }
    const seedIndex = SEED_KEYS.indexOf(key);
    if (seedIndex >= 0 && seedIndex < CROPS.length) {
      ui.selectedSeed = CROPS[seedIndex].id;
      ui.selectedTool = 'hand';
      toast(ui, `${CROPS[seedIndex].name} selected — click an empty bed to plant it.`);
    }
  });
}
