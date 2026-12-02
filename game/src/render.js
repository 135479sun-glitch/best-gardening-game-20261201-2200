// Rendering for Wrenhollow Garden: every pixel is drawn on one canvas —
// the sky, hills, fence and grass, the 8 beds with their plants, the seed
// shop, the harvest ledger, the 28-day calendar, the toolbar, the title,
// almanac and season-summary screens. Text is always measured AFTER the
// font is set, then shrunk until it fits its panel.

import {
  CALENDAR, CROP_BY_ID, CROPS, GARDEN, PALETTE, PANEL_LEFT, PANEL_RIGHT,
  PLOT_COLS, SEASON_DAYS, SEASON_NAME, GOAL_COINS, TOOLBAR, TOOLS,
  UPGRADES, VIEW_W, VIEW_H, WEATHER,
} from './config.js';
import { daysLeft, growthStage, isReady } from './garden.js';
import { drawPlant, drawScarecrow, drawWeed } from './plants.js';
import { harvestTotal, salePrice, seedTotal } from './state.js';

const FONT = '"Trebuchet MS", Verdana, sans-serif';

// ---- text helpers (measure AFTER setting the font) ----

function font(ctx, px, weight = '400') {
  ctx.font = `${weight} ${px}px ${FONT}`;
}

/** Set the font, then shrink it until `text` fits `maxWidth`. Returns the px used. */
export function fitFont(ctx, text, maxWidth, px, weight = '400') {
  let size = px;
  font(ctx, size, weight);
  while (size > 7 && ctx.measureText(text).width > maxWidth) {
    size -= 1;
    font(ctx, size, weight);
  }
  return size;
}

function text(ctx, str, x, y, px, weight, color, align = 'left') {
  font(ctx, px, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

// ---- geometry shared with input.js ----

export function bedRect(index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return {
    x: GARDEN.x + col * (GARDEN.bedW + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.bedH + GARDEN.gapY),
    w: GARDEN.bedW,
    h: GARDEN.bedH,
  };
}

export function seedRowRect(i) {
  return { x: PANEL_LEFT.x + 8, y: PANEL_LEFT.y + 34 + i * 36, w: PANEL_LEFT.w - 16, h: 33 };
}

export function toolRect(i) {
  return { x: TOOLBAR.x + 8 + i * 122, y: TOOLBAR.y + 8, w: 114, h: 84 };
}

export function endDayRect() {
  return { x: TOOLBAR.x + TOOLBAR.w - 196, y: TOOLBAR.y + 8, w: 188, h: 84 };
}

export function almanacRect() {
  return { x: TOOLBAR.x + TOOLBAR.w - 316, y: TOOLBAR.y + 8, w: 112, h: 84 };
}

export function muteRect() {
  return { x: TOOLBAR.x + TOOLBAR.w - 356, y: TOOLBAR.y + 8, w: 32, h: 84 };
}

export function compostRect() {
  return { x: TOOLBAR.x + 8 + 4 * 122, y: TOOLBAR.y + 8, w: 100, h: 84 };
}

export function upgradeRect(i) {
  return { x: TOOLBAR.x + 8 + 4 * 122 + 108 + i * 118, y: TOOLBAR.y + 8, w: 110, h: 84 };
}

export function sellRect() {
  return { x: PANEL_RIGHT.x + 8, y: PANEL_RIGHT.y + PANEL_RIGHT.h - 46, w: PANEL_RIGHT.w - 16, h: 36 };
}

export function playAgainRect() {
  return { x: VIEW_W / 2 - 110, y: 596, w: 220, h: 52 };
}

// ---- weather icons ----

export function drawWeatherIcon(ctx, kind, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'sun' || kind === 'heat') {
    ctx.fillStyle = kind === 'heat' ? '#f07f2e' : '#f2b234';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2b234'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * i) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
      ctx.stroke();
    }
    if (kind === 'heat') {
      ctx.strokeStyle = '#c85f16'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-r, r * 1.5); ctx.quadraticCurveTo(-r * 0.5, r, 0, r * 1.5); ctx.stroke();
    }
  } else if (kind === 'cloud') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.4, 0, r * 0.55, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.2, r * 0.65, 0, Math.PI * 2);
    ctx.arc(r * 0.6, r * 0.2, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'rain' || kind === 'storm') {
    ctx.fillStyle = '#b8c8d8';
    ctx.beginPath();
    ctx.arc(-r * 0.4, -r * 0.1, r * 0.55, 0, Math.PI * 2);
    ctx.arc(r * 0.3, -r * 0.3, r * 0.65, 0, Math.PI * 2);
    ctx.arc(r * 0.6, r * 0.1, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a8fc0'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const dx of [-r * 0.5, 0, r * 0.5]) {
      ctx.beginPath(); ctx.moveTo(dx, r * 0.6); ctx.lineTo(dx - 2, r * 1.1); ctx.stroke();
    }
    if (kind === 'storm') {
      ctx.fillStyle = '#f2c230';
      ctx.beginPath();
      ctx.moveTo(r * 0.9, r * 0.3); ctx.lineTo(r * 0.5, r * 1.3); ctx.lineTo(r * 0.85, r * 1.3);
      ctx.lineTo(r * 0.55, r * 2.1); ctx.lineTo(r * 1.2, r * 1.0); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// ---- background ----

function drawSky(ctx, game, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (game.timeOfDay === 'golden') {
    g.addColorStop(0, PALETTE.skyGoldenTop); g.addColorStop(1, PALETTE.skyGoldenBottom);
  } else if (game.timeOfDay === 'rain') {
    g.addColorStop(0, PALETTE.skyRainTop); g.addColorStop(1, PALETTE.skyRainBottom);
  } else {
    g.addColorStop(0, PALETTE.skyTop); g.addColorStop(1, PALETTE.skyBottom);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // sun (or grey sun behind rain)
  const sunX = 1180; const sunY = 34;
  ctx.fillStyle = game.timeOfDay === 'rain' ? 'rgba(240,220,140,0.55)' : '#ffd94d';
  ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI * i) / 4 + time * 0.05;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 26, sunY + Math.sin(a) * 26);
    ctx.lineTo(sunX + Math.cos(a) * 33, sunY + Math.sin(a) * 33);
    ctx.stroke();
  }

  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((time * 6 + i * 340) % 1400) - 60;
    const cy = 26 + i * 12;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.arc(cx + 16, cy - 5, 17, 0, Math.PI * 2);
    ctx.arc(cx + 34, cy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // distant hills
  ctx.fillStyle = '#8fc97a';
  ctx.beginPath(); ctx.moveTo(0, 150); ctx.quadraticCurveTo(300, 96, 640, 140); ctx.quadraticCurveTo(980, 100, 1280, 146); ctx.lineTo(1280, 170); ctx.lineTo(0, 170); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7ab864';
  ctx.beginPath(); ctx.moveTo(0, 168); ctx.quadraticCurveTo(420, 132, 840, 164); ctx.quadraticCurveTo(1080, 140, 1280, 166); ctx.lineTo(1280, 190); ctx.lineTo(0, 190); ctx.closePath(); ctx.fill();

  // grass
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 170, VIEW_W, VIEW_H - 170);
  // grass tufts and tiny wildflowers so no corner is empty
  for (let i = 0; i < 90; i += 1) {
    const gx = (i * 137.5) % VIEW_W;
    const gy = 176 + ((i * 53) % 520);
    ctx.strokeStyle = i % 3 === 0 ? PALETTE.grassDark : PALETTE.grassLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 2, gy - 6); ctx.stroke();
    if (i % 7 === 0) {
      ctx.fillStyle = ['#ff8fb0', '#ffffff', '#ffd94d'][i % 3];
      ctx.beginPath(); ctx.arc(gx + 4, gy - 5, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawFence(ctx, time) {
  // Butterflies drift over the beds — the one moving thing in the garden.
  // (The fence and pond the first draft drew here sat behind the HUD panels,
  // so they were invisible; the garden's life is above the beds instead.)
  const spots = [[420, 200], [880, 420], [640, 470]];
  spots.forEach(([bx, by], i) => {
    const x = bx + Math.sin(time * 0.5 + i * 2.1) * 26;
    const y = by + Math.cos(time * 0.7 + i * 1.3) * 12;
    const flap = Math.sin(time * 9 + i * 3) * 0.5;
    ctx.fillStyle = ['#ff9ecf', '#ffb84d', '#c09aff'][i];
    ctx.beginPath(); ctx.ellipse(x - 4, y, 5, 3, flap, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 4, y, 5, 3, -flap, 0, Math.PI * 2); ctx.fill();
  });
}

// ---- beds ----

function drawBed(ctx, game, plot, time, hover) {
  const r = bedRect(plot.index);
  // wooden border
  ctx.fillStyle = PALETTE.woodDark;
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
  ctx.fill();
  // soil: darker the wetter it is
  const wet = plot.moisture / 100;
  const soil = plot.moisture >= 60 ? PALETTE.soilWet : plot.moisture >= 30 ? PALETTE.soil : PALETTE.soilDry;
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 9);
  ctx.fill();
  // soil texture: furrows and dots
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const y = r.y + 34 + i * 34;
    ctx.beginPath(); ctx.moveTo(r.x + 10, y); ctx.lineTo(r.x + r.w - 10, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  for (let i = 0; i < 14; i += 1) {
    const dx = ((i * 47 + plot.index * 31) % (r.w - 20)) + 10;
    const dy = ((i * 29 + plot.index * 17) % (r.h - 60)) + 30;
    ctx.beginPath(); ctx.arc(r.x + dx, r.y + dy, 2, 0, Math.PI * 2); ctx.fill();
  }
  // moisture shimmer on wet soil
  if (wet >= 0.6) {
    ctx.fillStyle = 'rgba(120,180,230,0.18)';
    ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h - 22, 60, 8, 0, 0, Math.PI * 2); ctx.fill();
  }

  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 46;
  if (plot.weed) drawWeed(ctx, r.x + 26, baseY, 1);
  if (plot.cropId) {
    const stage = growthStage(plot);
    // thirsty crops droop: draw them tilted and pale
    if (!isReady(plot) && plot.moisture < CROP_BY_ID[plot.cropId].thirst) {
      ctx.save();
      ctx.translate(cx, baseY);
      ctx.rotate(0.08);
      ctx.globalAlpha = 0.75;
      ctx.translate(-cx, -baseY);
      drawPlant(ctx, plot.cropId, stage, cx, baseY, 92, time);
      ctx.restore();
    } else {
      drawPlant(ctx, plot.cropId, stage, cx, baseY, 92, time);
    }
  } else if (!plot.weed) {
    // empty bed: a few tilled mounds and a seed hint
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (const dx of [-52, 0, 52]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, baseY, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, 'empty bed', cx, baseY - 8, 12, '400', 'rgba(255,255,255,0.5)', 'center');
  }

  // pest badges, named
  if (plot.aphids) {
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, r.x + r.w - 92, r.y + 6, 86, 20, 9);
    ctx.fill();
    text(ctx, 'APHIDS! spray', r.x + r.w - 49, r.y + 20, 11, '700', '#ffffff', 'center');
  }
  if (plot.weed) {
    ctx.fillStyle = '#7a6a2a';
    roundRect(ctx, r.x + 6, r.y + 6, 66, 20, 9);
    ctx.fill();
    text(ctx, 'WEED', r.x + 39, r.y + 20, 11, '700', '#ffffff', 'center');
  }

  // label strip: crop name + days left or READY + sell price
  ctx.fillStyle = 'rgba(40,26,12,0.78)';
  roundRect(ctx, r.x + 6, r.y + r.h - 40, r.w - 12, 34, 7);
  ctx.fill();
  if (plot.cropId) {
    const crop = CROP_BY_ID[plot.cropId];
    const ready = isReady(plot);
    const left = ready ? 'READY!' : `${daysLeft(plot)}d left`;
    const price = salePrice(game, crop);
    const label = `${crop.short.toUpperCase()} · ${left} · sells ${price}c`;
    fitFont(ctx, label, r.w - 22, 12, '700');
    ctx.fillStyle = ready ? '#ffe27a' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, r.y + r.h - 26);
    // moisture bar
    const barW = r.w - 22;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(r.x + 11, r.y + r.h - 18, barW, 5);
    ctx.fillStyle = plot.moisture >= crop.thirst ? '#6fc3ff' : '#ff9a5a';
    ctx.fillRect(r.x + 11, r.y + r.h - 18, barW * (plot.moisture / 100), 5);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    font(ctx, 9, '400');
    ctx.textAlign = 'right';
    ctx.fillText(`water ${Math.round(plot.moisture)}`, r.x + r.w - 12, r.y + r.h - 8);
    ctx.textAlign = 'left';
  } else {
    fitFont(ctx, `Bed ${plot.index + 1} — plant a seed`, r.w - 22, 12, '400');
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'center';
    ctx.fillText(`Bed ${plot.index + 1} — plant a seed`, cx, r.y + r.h - 26);
    const barW = r.w - 22;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(r.x + 11, r.y + r.h - 18, barW, 5);
    ctx.fillStyle = '#6fc3ff';
    ctx.fillRect(r.x + 11, r.y + r.h - 18, barW * (plot.moisture / 100), 5);
    ctx.textAlign = 'left';
  }

  if (hover) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
    ctx.stroke();
  }
}

// ---- top bar + calendar ----

function drawTopBar(ctx, game) {
  ctx.fillStyle = 'rgba(58,42,24,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 56);
  // a small sunflower marks the title
  ctx.fillStyle = '#f2c230';
  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI * i) / 4;
    ctx.beginPath(); ctx.ellipse(30 + Math.cos(a) * 9, 22 + Math.sin(a) * 9, 5, 3, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#8a5a1d';
  ctx.beginPath(); ctx.arc(30, 22, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'Wrenhollow Garden', 48, 24, 22, '700', '#ffe9b0');
  text(ctx, `${SEASON_NAME} Fair  ·  Day ${Math.min(game.day, SEASON_DAYS)} of ${SEASON_DAYS}`, 48, 44, 13, '400', '#e8d9b8');

  const fav = CROP_BY_ID[game.favourite];
  const favText = `FAIR FAVOURITE: ${fav.name.toUpperCase()} +50%`;
  fitFont(ctx, favText, 300, 13, '700');
  ctx.fillStyle = '#ffe27a';
  ctx.textAlign = 'center';
  ctx.fillText(favText, 640, 24);

  // goal progress bar
  const barX = 500; const barW = 280; const barY = 34;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX, barY, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#f2b234';
  roundRect(ctx, barX, barY, barW * Math.min(1, game.coins / GOAL_COINS), 12, 6);
  ctx.fill();
  text(ctx, `GOAL ${game.coins}c / ${GOAL_COINS}c`, 640, 44, 11, '700', '#ffffff', 'center');

  const right = `Coins ${game.coins}c   ·   Seeds ${seedTotal(game)}   ·   Harvest ${harvestTotal(game)}`;
  fitFont(ctx, right, 330, 15, '700');
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(right, VIEW_W - 16, 26);
  text(ctx, `Banked ${game.coinsEarned}c  ·  Spent ${game.coinsSpent}c`, VIEW_W - 16, 45, 11, '400', '#e8d9b8', 'right');
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, game) {
  panel(ctx, CALENDAR.x, CALENDAR.y, CALENDAR.w, CALENDAR.h, 'rgba(255,248,231,0.96)');
  text(ctx, 'SEASON', CALENDAR.x + 10, CALENDAR.y + 28, 11, '700', PALETTE.inkSoft);
  const cellW = (CALENDAR.w - 78) / SEASON_DAYS;
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const x = CALENDAR.x + 70 + (d - 1) * cellW;
    const w = cellW - 3;
    const isToday = d === game.day && !game.over;
    const isPast = d < game.day;
    ctx.fillStyle = isToday ? '#ffe9a8' : isPast ? '#efe3c8' : '#ffffff';
    roundRect(ctx, x, CALENDAR.y + 5, w, CALENDAR.h - 10, 5);
    ctx.fill();
    if (isToday) {
      ctx.strokeStyle = '#c78d1d'; ctx.lineWidth = 2; ctx.stroke();
    }
    text(ctx, `${d}`, x + w / 2, CALENDAR.y + 15, 9, '700', isPast ? '#9a8a6a' : PALETTE.ink, 'center');
    drawWeatherIcon(ctx, game.weather[d - 1], x + w / 2, CALENDAR.y + 29, 7);
  }
  const w = game.weather[Math.min(game.day, SEASON_DAYS) - 1];
  text(ctx, `Today: ${WEATHER[w].label}`, CALENDAR.x + CALENDAR.w - 8, CALENDAR.y + 28, 11, '700', PALETTE.inkSoft, 'right');
}

// ---- side panels ----

function drawSeedShop(ctx, game, ui) {
  panel(ctx, PANEL_LEFT.x, PANEL_LEFT.y, PANEL_LEFT.w, PANEL_LEFT.h);
  text(ctx, 'SEED SHOP', PANEL_LEFT.x + 12, PANEL_LEFT.y + 22, 14, '700', PALETTE.ink);
  text(ctx, `${CROPS.length} crops · click to plant`, PANEL_LEFT.x + 12, PANEL_LEFT.y + 36, 10, '400', PALETTE.inkSoft);
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const r = seedRowRect(i);
    const owned = game.seeds[crop.id];
    const selected = ui.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : i % 2 === 0 ? '#fdf3d8' : '#fff8e7';
    roundRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    if (selected) { ctx.strokeStyle = '#c78d1d'; ctx.lineWidth = 2; ctx.stroke(); }
    // crop dot
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(r.x + 10, r.y + 16, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(r.x + 10, r.y + 10, 3, 0, Math.PI * 2); ctx.fill();
    const name = `${crop.short} · ${crop.daysToGrow}d`;
    fitFont(ctx, name, 84, 11, '700');
    ctx.fillStyle = owned > 0 ? PALETTE.ink : '#b0a080';
    ctx.textAlign = 'left';
    ctx.fillText(name, r.x + 20, r.y + 14);
    font(ctx, 10, '400');
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`sells ${salePrice(game, crop)}c`, r.x + 20, r.y + 27);
    // owned count
    text(ctx, `x${owned}`, r.x + 118, r.y + 20, 12, '700', owned > 0 ? PALETTE.ink : '#b0a080', 'center');
    // buy button
    ctx.fillStyle = game.coins >= crop.seedPrice ? '#5da342' : '#c8b898';
    roundRect(ctx, r.x + 138, r.y + 5, 46, 23, 6);
    ctx.fill();
    text(ctx, `+ ${crop.seedPrice}c`, r.x + 161, r.y + 21, 10, '700', '#ffffff', 'center');
  }
  text(ctx, 'Keys 1–9, 0, -, = pick a seed', PANEL_LEFT.x + 12, PANEL_LEFT.y + PANEL_LEFT.h - 10, 10, '400', PALETTE.inkSoft);
}

function drawHarvestLedger(ctx, game) {
  panel(ctx, PANEL_RIGHT.x, PANEL_RIGHT.y, PANEL_RIGHT.w, PANEL_RIGHT.h);
  text(ctx, 'HARVEST BASKET', PANEL_RIGHT.x + 12, PANEL_RIGHT.y + 22, 14, '700', PALETTE.ink);
  let totalValue = 0;
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const n = game.harvest[crop.id];
    const value = n * salePrice(game, crop);
    totalValue += value;
    const y = PANEL_RIGHT.y + 34 + i * 30;
    ctx.fillStyle = i % 2 === 0 ? '#fdf3d8' : '#fff8e7';
    roundRect(ctx, PANEL_RIGHT.x + 8, y, PANEL_RIGHT.w - 16, 27, 6);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(PANEL_RIGHT.x + 20, y + 13, 5, 0, Math.PI * 2); ctx.fill();
    fitFont(ctx, crop.short, 76, 11, '700');
    ctx.fillStyle = n > 0 ? PALETTE.ink : '#b0a080';
    ctx.textAlign = 'left';
    ctx.fillText(crop.short, PANEL_RIGHT.x + 30, y + 17);
    text(ctx, `x${n}`, PANEL_RIGHT.x + 118, y + 17, 12, '700', n > 0 ? PALETTE.ink : '#b0a080', 'center');
    text(ctx, n > 0 ? `${value}c` : '—', PANEL_RIGHT.x + PANEL_RIGHT.w - 18, y + 17, 11, '400', PALETTE.inkSoft, 'right');
  }
  const y = PANEL_RIGHT.y + 34 + CROPS.length * 30;
  text(ctx, `Basket value: ${totalValue}c`, PANEL_RIGHT.x + 12, y + 16, 12, '700', PALETTE.ink);
  text(ctx, `Sold so far: ${game.stats.soldCount} crops · ${game.coinsEarned}c`, PANEL_RIGHT.x + 12, y + 32, 10, '400', PALETTE.inkSoft);
  const sell = sellRect();
  ctx.fillStyle = totalValue > 0 ? '#c78d1d' : '#c8b898';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  text(ctx, totalValue > 0 ? `SELL ALL — ${totalValue}c  (S)` : 'SELL ALL  (S)', sell.x + sell.w / 2, sell.y + 23, 13, '700', '#ffffff', 'center');
}

// ---- toolbar ----

function drawToolbar(ctx, game, ui) {
  panel(ctx, TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, TOOLBAR.h, 'rgba(255,248,231,0.96)');
  for (let i = 0; i < TOOLS.length; i += 1) {
    const tool = TOOLS[i];
    const r = toolRect(i);
    const selected = ui.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fdf3d8';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#c78d1d' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    // tool glyph
    drawToolGlyph(ctx, tool.id, r.x + r.w / 2, r.y + 26, 1);
    text(ctx, tool.name, r.x + r.w / 2, r.y + 52, 12, '700', PALETTE.ink, 'center');
    fitFont(ctx, `[${tool.key}] ${tool.blurb}`, r.w - 8, 9, '400');
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.textAlign = 'center';
    ctx.fillText(`[${tool.key}] ${tool.blurb}`, r.x + r.w / 2, r.y + 68);
    ctx.textAlign = 'left';
  }

  const comp = compostRect();
  ctx.fillStyle = '#fdf3d8';
  roundRect(ctx, comp.x, comp.y, comp.w, comp.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, `Compost x${game.compost}`, comp.x + comp.w / 2, comp.y + 26, 12, '700', PALETTE.ink, 'center');
  text(ctx, 'click a bed', comp.x + comp.w / 2, comp.y + 44, 10, '400', PALETTE.inkSoft, 'center');
  text(ctx, 'to grow +1 day', comp.x + comp.w / 2, comp.y + 58, 10, '400', PALETTE.inkSoft, 'center');
  text(ctx, '[C] use', comp.x + comp.w / 2, comp.y + 74, 9, '400', PALETTE.inkSoft, 'center');

  for (let i = 0; i < UPGRADES.length - 1; i += 1) {
    const up = UPGRADES[i];
    const owned = game.upgrades[up.id];
    const r = upgradeRect(i);
    ctx.fillStyle = owned ? '#d8ecc8' : '#fdf3d8';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, up.name, r.x + r.w / 2, r.y + 24, 12, '700', PALETTE.ink, 'center');
    text(ctx, owned ? 'OWNED ✓' : `${up.price}c — click to buy`, r.x + r.w / 2, r.y + 42, 10, '700', owned ? '#3c7a36' : PALETTE.inkSoft, 'center');
    const blurb = up.id === 'copperCan' ? 'water +95' : 'crows never steal';
    text(ctx, blurb, r.x + r.w / 2, r.y + 58, 9, '400', PALETTE.inkSoft, 'center');
  }

  const mute = muteRect();
  ctx.fillStyle = '#fdf3d8';
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, ui.muted ? '🔇' : '♪', mute.x + mute.w / 2, mute.y + 34, 15, '700', PALETTE.ink, 'center');
  text(ctx, '[M]', mute.x + mute.w / 2, mute.y + 58, 9, '400', PALETTE.inkSoft, 'center');

  const alm = almanacRect();
  ctx.fillStyle = '#e8d8f2';
  roundRect(ctx, alm.x, alm.y, alm.w, alm.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#a87fc0'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'ALMANAC', alm.x + alm.w / 2, alm.y + 34, 13, '700', '#5a3a78', 'center');
  text(ctx, '12 crops · pests', alm.x + alm.w / 2, alm.y + 52, 10, '400', '#5a3a78', 'center');
  text(ctx, '[A]', alm.x + alm.w / 2, alm.y + 68, 9, '400', '#5a3a78', 'center');

  const end = endDayRect();
  ctx.fillStyle = '#c78d1d';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a5f10'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, game.over ? 'SEASON OVER' : 'END DAY  [Space]', end.x + end.w / 2, end.y + 36, 15, '700', '#ffffff', 'center');
  const w = game.weather[Math.min(game.day, SEASON_DAYS) - 1];
  text(ctx, game.over ? 'see your summary' : `tomorrow: ${WEATHER[w].label}`, end.x + end.w / 2, end.y + 58, 11, '400', '#fff3d0', 'center');
}

export function drawToolGlyph(ctx, toolId, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (toolId === 'hand') {
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath(); ctx.ellipse(i * 6, -12, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (toolId === 'can') {
    // watering can, the gardener's hand tool
    ctx.fillStyle = '#5a8fc0';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a7aa8';
    ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(18, -8); ctx.lineTo(19, -4); ctx.lineTo(11, 3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a7aa8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-8, -4, 7, Math.PI * 0.6, Math.PI * 1.7); ctx.stroke();
    ctx.fillStyle = '#7ec8e8';
    for (const [dx, dy] of [[16, 2], [20, 5], [14, 7]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (toolId === 'spray') {
    ctx.fillStyle = '#8a4fc0';
    ctx.fillRect(-5, -6, 10, 14);
    ctx.fillStyle = '#6a3a98';
    ctx.fillRect(-3, -12, 6, 7);
    ctx.fillStyle = '#b678e8';
    ctx.beginPath(); ctx.moveTo(5, -10); ctx.lineTo(12, -12); ctx.lineTo(12, -8); ctx.lineTo(5, -7); ctx.closePath(); ctx.fill();
  } else if (toolId === 'shovel') {
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, 10); ctx.lineTo(6, -6); ctx.stroke();
    ctx.fillStyle = '#b8c8d8';
    ctx.beginPath(); ctx.ellipse(8, -9, 5, 7, 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- events feed + toast ----

function drawEventsFeed(ctx, game) {
  const x = GARDEN.x; const y = 538; const w = 824; const h = 62;
  panel(ctx, x, y, w, h, 'rgba(255,248,231,0.92)');
  text(ctx, 'GARDEN NEWS', x + 12, y + 17, 11, '700', PALETTE.inkSoft);
  const lines = game.events.slice(0, 2);
  if (lines.length === 0) {
    text(ctx, 'A quiet spring morning. Plant seeds, water them, and end the day to watch them grow.', x + 12, y + 40, 12, '400', PALETTE.inkSoft);
  } else {
    lines.forEach((line, i) => {
      fitFont(ctx, line, w - 24, 12, '400');
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'left';
      ctx.fillText(line, x + 12, y + 36 + i * 15);
    });
  }
}

function drawToast(ctx, ui) {
  if (!ui.toast || ui.toastUntil < performance.now()) return;
  const msg = ui.toast;
  fitFont(ctx, msg, 700, 15, '700');
  const w = Math.min(720, ctx.measureText(msg).width + 32);
  ctx.fillStyle = 'rgba(58,42,24,0.94)';
  roundRect(ctx, VIEW_W / 2 - w / 2, 108, w, 34, 17);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(msg, VIEW_W / 2, 130);
  ctx.textAlign = 'left';
}

// ---- screens ----

function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(30,20,10,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 290, 130, 700, 430, 'rgba(255,248,231,0.97)');
  text(ctx, 'Wrenhollow Garden', 640, 196, 44, '700', PALETTE.ink, 'center');
  text(ctx, 'A 28-day spring garden · grow, harvest & sell for the fair', 640, 228, 16, '400', PALETTE.inkSoft, 'center');
  const lines = [
    '12 CROPS  ·  4 TOOLS  ·  3 UPGRADES  ·  5 WEATHER KINDS',
    'APHIDS, CROWS & SLUGS prowl the beds — spray, scare & guard.',
    'Water carries between days. Rain waters for free. Heatwaves dry the soil.',
    `Goal: bank ${GOAL_COINS} coins by Day ${SEASON_DAYS} for 3 stars at the fair.`,
    '',
    'Click a seed, click a bed to plant · W for the watering can',
    'Click a ripe crop to harvest · S sells the basket · Space ends the day',
    'A opens the Almanac — every crop, pest and weather, with numbers.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 272 + i * 26, i < 4 ? 14 : 13, i < 4 ? '700' : '400', i < 4 ? '#3c7a36' : PALETTE.ink, 'center');
  });
  const pulse = 0.75 + 0.25 * Math.sin(time * 2.5);
  ctx.globalAlpha = pulse;
  text(ctx, '— Click anywhere to start —', 640, 520, 18, '700', '#c78d1d', 'center');
  ctx.globalAlpha = 1;
}

function drawAlmanac(ctx, game) {
  ctx.fillStyle = 'rgba(30,20,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 90, 46, 1100, 628, 'rgba(255,248,231,0.98)');
  text(ctx, 'THE GARDENER’S ALMANAC', 640, 92, 26, '700', PALETTE.ink, 'center');
  text(ctx, 'Every crop, pest and weather — with the numbers. Press A or Esc to close.', 640, 116, 13, '400', PALETTE.inkSoft, 'center');
  // crop table, 2 columns x 6 rows
  CROPS.forEach((crop, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 120 + col * 540;
    const y = 140 + row * 62;
    ctx.fillStyle = row % 2 === 0 ? '#fdf3d8' : '#fff8e7';
    roundRect(ctx, x, y, 520, 56, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(x + 22, y + 28, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(x + 22, y + 18, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, x + 42, y + 24, 15, '700', PALETTE.ink);
    text(ctx, crop.blurb, x + 42, y + 44, 11, '400', PALETTE.inkSoft);
    const nums = `${crop.daysToGrow}d · seed ${crop.seedPrice}c · sells ${salePrice(game, crop)}c${game.favourite === crop.id ? ' ★ FAVOURITE' : ''} · thirst ${crop.thirst}`;
    fitFont(ctx, nums, 200, 12, '700');
    ctx.fillStyle = game.favourite === crop.id ? '#c78d1d' : PALETTE.ink;
    ctx.textAlign = 'right';
    ctx.fillText(nums, x + 500, y + 32);
    ctx.textAlign = 'left';
  });
  const gy = 140 + 6 * 62 + 12;
  text(ctx, 'PESTS & WEATHER', 120, gy + 18, 14, '700', PALETTE.ink);
  const notes = [
    'APHIDS — stop a crop growing until sprayed off [R].',
    'CROWS — steal one ripe crop at dawn. A scarecrow (45c) stops them.',
    'SLUGS — eat young sprouts overnight. Nothing stops them but luck.',
    'WEEDS — drink 15 water a day. Pull with the Hand [E].',
    'HEATWAVE — soil dries -40 overnight. Water deep the day before.',
    'SPRING STORM — heavy rain waters all beds +45, but weeds may follow.',
  ];
  notes.forEach((n, i) => text(ctx, '•  ' + n, 120, gy + 42 + i * 20, 12, '400', PALETTE.inkSoft));
}

function drawSummary(ctx, game) {
  ctx.fillStyle = 'rgba(30,20,10,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 330, 90, 620, 520, 'rgba(255,248,231,0.98)');
  text(ctx, 'SEASON SUMMARY', 640, 140, 30, '700', PALETTE.ink, 'center');
  text(ctx, `Spring Fair · ${SEASON_DAYS} days in Wrenhollow Garden`, 640, 166, 14, '400', PALETTE.inkSoft, 'center');
  // stars
  for (let i = 0; i < 3; i += 1) {
    const x = 640 + (i - 1) * 64;
    ctx.save();
    ctx.translate(x, 208);
    ctx.fillStyle = i < game.stars ? '#f2b234' : '#d8cbb0';
    ctx.beginPath();
    for (let k = 0; k < 10; k += 1) {
      const rad = k % 2 === 0 ? 26 : 11;
      const a = (Math.PI * k) / 5 - Math.PI / 2;
      const px = Math.cos(a) * rad; const py = Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  text(ctx, game.stars >= 3 ? 'THREE STARS — Fair Champion!' : game.stars === 2 ? 'TWO STARS — a fine garden!' : game.stars === 1 ? 'ONE STAR — the fair noticed!' : 'No stars this year — plant earlier next spring!', 640, 258, 15, '700', '#c78d1d', 'center');
  const best = game.stats.bestCrop ? CROP_BY_ID[game.stats.bestCrop] : null;
  const rows = [
    ['Coins banked', `${game.coins}c  (goal ${GOAL_COINS}c)`],
    ['Coins earned selling', `${game.coinsEarned}c`],
    ['Crops planted', `${game.stats.planted}`],
    ['Crops harvested', `${game.stats.harvested}`],
    ['Crops sold', `${game.stats.soldCount}`],
    ['Best crop', best ? `${best.name} — ${game.stats.bestCropCount} harvested` : '—'],
    ['Aphids cleared', `${game.stats.aphidsCleared}`],
    ['Weeds pulled', `${game.stats.weedsPulled}`],
    ['Lost to crows / slugs', `${game.stats.crowsLost} / ${game.stats.slugsLost}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 292 + i * 28;
    ctx.fillStyle = i % 2 === 0 ? '#fdf3d8' : '#fff8e7';
    roundRect(ctx, 380, y - 18, 520, 24, 6);
    ctx.fill();
    text(ctx, label, 396, y, 13, '400', PALETTE.inkSoft);
    text(ctx, value, 884, y, 13, '700', PALETTE.ink, 'right');
  });
  const again = playAgainRect();
  ctx.fillStyle = '#c78d1d';
  roundRect(ctx, again.x, again.y, again.w, again.h, 10);
  ctx.fill();
  text(ctx, 'PLAY AGAIN  [Enter]', again.x + again.w / 2, again.y + 33, 16, '700', '#ffffff', 'center');
}

// ---- the watering can in hand + cursor ----

function drawCursorCan(ctx, ui, time) {
  if (ui.selectedTool !== 'can' || !ui.mouse) return;
  const { x, y } = ui.mouse;
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawToolGlyph(ctx, 'can', x + 14, y - 14, 1.6);
  ctx.restore();
  // droplets falling from the spout (driven by the scene clock, so a
  // screenshot frame is identical every time it is taken)
  ctx.fillStyle = 'rgba(110,180,235,0.8)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 34 + i * 4, y + 6 + ((time * 11 + i * 7) % 14), 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- main draw ----

export function drawScene(ctx, game, ui, time) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky(ctx, game, time);
  drawTopBar(ctx, game);
  drawCalendar(ctx, game);
  for (const plot of game.plots) drawBed(ctx, game, plot, time, ui.hoverPlot === plot.index);
  // The scarecrow stands in the corner of Bed 1, guarding the garden.
  if (game.upgrades.scarecrow) drawScarecrow(ctx, 255, 168, 0.75, time);
  drawFence(ctx, time); // butterflies over the beds
  drawSeedShop(ctx, game, ui);
  drawHarvestLedger(ctx, game);
  drawEventsFeed(ctx, game);
  drawToolbar(ctx, game, ui);
  drawToast(ctx, ui);
  drawCursorCan(ctx, ui, time);
  if (ui.screen === 'title') drawTitle(ctx, game, time);
  else if (ui.screen === 'almanac') drawAlmanac(ctx, game);
  else if (game.over) drawSummary(ctx, game);
}
