// Bootstrap for Wrenhollow Garden: sizes the canvas to the window, runs the
// frame loop, and wires input and sound. With ?shot=planted|growing|harvest|
// summary it opens that screenshot scene directly (deterministic, fixed
// clock) instead of the title screen.

import { VIEW_H, VIEW_W } from './config.js';
import { GardenAudio } from './audio.js';
import { attachInput, makeUi } from './input.js';
import { drawScene } from './render.js';
import { buildShotScene } from './shots.js';
import { createGame } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || '7');
const seed = Number.isFinite(seedParam) ? seedParam : 7;

const gameRef = { game: createGame(seed) };
const ui = makeUi();
const audio = new GardenAudio();

// A shot scene plays the real rules forward, then freezes the clock so the
// frame is identical every time it is taken.
let frozenTime = null;
if (shotName) {
  try {
    const scene = buildShotScene(shotName);
    gameRef.game = scene.game;
    Object.assign(ui, scene.ui);
    frozenTime = 2.0;
    window.__shot = { name: shotName, day: scene.game.day, coins: scene.game.coins, over: scene.game.over, stars: scene.game.stars };
  } catch (err) {
    console.error(err);
    document.title = `shot error: ${err.message}`;
  }
}

window.__game = gameRef;
window.__ui = ui;
window.__audio = audio;

attachInput(canvas, gameRef, ui, audio);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const w = Math.floor(VIEW_W * scale);
  const h = Math.floor(VIEW_H * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let firstFrame = true;
function frame(nowMs) {
  const time = frozenTime !== null ? frozenTime : nowMs / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawScene(ctx, gameRef.game, ui, time);
  if (firstFrame) {
    firstFrame = false;
    window.__ready = true;
    document.title = 'Wrenhollow Garden';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
