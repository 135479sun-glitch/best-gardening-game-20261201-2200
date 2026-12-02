// Plant art for Wrenhollow Garden: every one of the 12 crops is drawn from
// canvas paths, with a distinct silhouette at each of the 5 growth stages —
// a sprout, a young plant, a maturing plant and the ripe crop are all
// recognisable without a label. No images are loaded; this is the art.

import { CROP_BY_ID } from './config.js';

// Height of a fully grown plant, in pixels, relative to a bed.
const HEIGHT = {
  radish: 62, lettuce: 58, starpetal: 66, pea: 108, onion: 64, carrot: 60,
  strawberry: 56, tomato: 96, cabbage: 62, corn: 128, pumpkin: 78, sunflower: 132,
};

function ellipse(ctx, x, y, rx, ry, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, color, width = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.quadraticCurveTo(x + 3, (y0 + y1) / 2, x, y1);
  ctx.stroke();
}

function fruitBall(ctx, x, y, r, color, dark) {
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(x + 1.5, y + 2, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

function sparkle(ctx, x, y, r, time) {
  const tw = 0.6 + 0.4 * Math.sin(time * 3 + x);
  ctx.save();
  ctx.globalAlpha = tw;
  ctx.fillStyle = '#ffe27a';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function star(ctx, x, y, r, color, points = 5) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI * i) / points - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/** The generic sprout every crop starts as: two leaves over a soil mound. */
function drawSprout(ctx, cx, baseY, s, crop) {
  const h = 14 * s;
  stem(ctx, cx, baseY, baseY - h, crop.leafDark, 2.5);
  leaf(ctx, cx, baseY - h * 0.7, -0.9, 11 * s, crop.leaf);
  leaf(ctx, cx, baseY - h * 0.7, 0.9 - Math.PI, 11 * s, crop.leafDark);
  leaf(ctx, cx, baseY - h, -0.4, 8 * s, crop.leaf);
}

/** Young plant: a small leafy bush, crop-coloured, before any fruit shows. */
function drawYoung(ctx, cx, baseY, s, crop) {
  const h = 30 * s;
  stem(ctx, cx, baseY, baseY - h, crop.leafDark, 3);
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i - 2) * 0.55;
    leaf(ctx, cx, baseY - h * (0.45 + (i % 2) * 0.25), a, 16 * s, i % 2 ? crop.leaf : crop.leafDark);
  }
  ellipse(ctx, cx, baseY - h - 4 * s, 7 * s, 5 * s, 0, crop.leaf);
}

/**
 * Draw one crop at growth stage 0..4, centred at (cx, baseY) on the soil.
 * `size` scales the whole plant; `time` drives the ready sparkle.
 */
export function drawPlant(ctx, cropId, stage, cx, baseY, size, time) {
  const crop = CROP_BY_ID[cropId];
  const s = size / 100;
  const h = HEIGHT[cropId] * s;
  if (stage === 0) { drawSprout(ctx, cx, baseY, s * 1.4, crop); return; }
  if (stage === 1) { drawYoung(ctx, cx, baseY, s, crop); return; }

  const grow = [0, 0.45, 0.7, 0.88, 1][stage];
  const ph = h * grow;

  // --- crop-specific mature shapes, scaled by growth ---
  if (cropId === 'radish') {
    for (let i = 0; i < 4; i += 1) leaf(ctx, cx, baseY - 8 * s, -Math.PI / 2 + (i - 1.5) * 0.5, 18 * s * grow, i % 2 ? crop.leaf : crop.leafDark);
    const r = 13 * s * grow;
    fruitBall(ctx, cx, baseY - 6 * s, Math.max(3, r), crop.fruit, crop.fruitDark);
    if (stage >= 3) { ctx.fillStyle = crop.leafDark; ctx.fillRect(cx - 1, baseY - 14 * s, 2, 6 * s); }
  } else if (cropId === 'lettuce') {
    for (let i = 0; i < 7; i += 1) {
      const a = (Math.PI * 2 * i) / 7;
      ellipse(ctx, cx + Math.cos(a) * 9 * s * grow, baseY - 10 * s - Math.sin(a) * 5 * s, 10 * s * grow, 7 * s * grow, a, i % 2 ? crop.leaf : crop.leafDark);
    }
    ellipse(ctx, cx, baseY - 12 * s, 11 * s * grow, 8 * s * grow, 0, crop.fruit);
  } else if (cropId === 'starpetal') {
    stem(ctx, cx, baseY, baseY - ph, crop.leafDark, 3);
    leaf(ctx, cx, baseY - ph * 0.5, -0.8, 12 * s, crop.leaf);
    leaf(ctx, cx, baseY - ph * 0.6, Math.PI + 0.8, 12 * s, crop.leafDark);
    if (stage >= 2) star(ctx, cx, baseY - ph - 4 * s, 10 * s * grow, crop.fruit);
    if (stage >= 3) {
      star(ctx, cx - 12 * s, baseY - ph * 0.7, 7 * s, crop.fruitDark);
      star(ctx, cx + 12 * s, baseY - ph * 0.55, 7 * s, crop.fruit);
    }
    if (stage >= 4) { ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(cx, baseY - ph - 4 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill(); }
  } else if (cropId === 'pea') {
    stem(ctx, cx, baseY, baseY - ph, crop.leafDark, 3);
    for (let i = 0; i < 4; i += 1) {
      const y = baseY - (ph * (i + 1)) / 5;
      leaf(ctx, cx, y, i % 2 ? -0.7 : Math.PI + 0.7, 11 * s, i % 2 ? crop.leaf : crop.leafDark);
    }
    // curling tendril at the top
    ctx.strokeStyle = crop.leafDark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx + 6 * s, baseY - ph - 4 * s, 5 * s, 0, Math.PI * 1.5); ctx.stroke();
    if (stage >= 2) {
      for (let i = 0; i < stage - 1; i += 1) {
        const y = baseY - ph * (0.35 + i * 0.18);
        ctx.fillStyle = crop.fruitDark;
        ctx.beginPath(); ctx.ellipse(cx + 7 * s, y, 4 * s, 9 * s, 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
        ctx.beginPath(); ctx.ellipse(cx + 6 * s, y - 1, 3 * s, 8 * s, 0.15, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (cropId === 'onion') {
    for (let i = 0; i < 5; i += 1) {
      const x = cx + (i - 2) * 5 * s;
      ctx.strokeStyle = i % 2 ? crop.leaf : crop.leafDark;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, baseY - 2 * s);
      ctx.quadraticCurveTo(x + (i - 2) * 3 * s, baseY - ph * 0.6, x + (i - 2) * 6 * s, baseY - ph);
      ctx.stroke();
    }
    const r = 11 * s * grow;
    fruitBall(ctx, cx, baseY - 4 * s, Math.max(3, r), crop.fruit, crop.fruitDark);
  } else if (cropId === 'carrot') {
    for (let i = 0; i < 5; i += 1) leaf(ctx, cx, baseY - 6 * s, -Math.PI / 2 + (i - 2) * 0.45, 17 * s * grow, i % 2 ? crop.leaf : crop.leafDark);
    ctx.fillStyle = crop.fruitDark;
    ctx.beginPath(); ctx.moveTo(cx - 7 * s, baseY - 4 * s); ctx.lineTo(cx + 7 * s, baseY - 4 * s); ctx.lineTo(cx, baseY + 8 * s * grow); ctx.closePath(); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.moveTo(cx - 5 * s, baseY - 4 * s); ctx.lineTo(cx + 5 * s, baseY - 4 * s); ctx.lineTo(cx, baseY + 6 * s * grow); ctx.closePath(); ctx.fill();
  } else if (cropId === 'strawberry') {
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * 2 * i) / 6;
      ellipse(ctx, cx + Math.cos(a) * 11 * s * grow, baseY - 9 * s - Math.sin(a) * 4 * s, 9 * s * grow, 6 * s * grow, a, i % 2 ? crop.leaf : crop.leafDark);
    }
    if (stage >= 2) {
      const spots = [[-9, -2], [8, -4], [0, 2], [-3, -8]];
      spots.slice(0, stage).forEach(([dx, dy]) => {
        fruitBall(ctx, cx + dx * s, baseY + dy * s, 5 * s * grow, crop.fruit, crop.fruitDark);
      });
    }
  } else if (cropId === 'tomato') {
    stem(ctx, cx, baseY, baseY - ph, crop.leafDark, 3.5);
    for (let i = 0; i < 4; i += 1) {
      const y = baseY - (ph * (i + 1)) / 5;
      leaf(ctx, cx, y, i % 2 ? -0.8 : Math.PI + 0.8, 13 * s, i % 2 ? crop.leaf : crop.leafDark);
    }
    if (stage >= 2) {
      const spots = [[-10, -ph * 0.45], [9, -ph * 0.62], [0, -ph * 0.8]];
      spots.slice(0, stage - 1).forEach(([dx, dy]) => fruitBall(ctx, cx + dx * s, baseY + dy, 7 * s * grow, stage >= 4 ? crop.fruit : '#7fae4e', crop.fruitDark));
    }
  } else if (cropId === 'cabbage') {
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8;
      ellipse(ctx, cx + Math.cos(a) * 10 * s * grow, baseY - 11 * s - Math.sin(a) * 6 * s, 11 * s * grow, 8 * s * grow, a, i % 2 ? crop.leaf : crop.leafDark);
    }
    ellipse(ctx, cx, baseY - 13 * s, 13 * s * grow, 10 * s * grow, 0, crop.fruit);
    ctx.strokeStyle = crop.fruitDark; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, baseY - 13 * s, 7 * s * grow, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (cropId === 'corn') {
    stem(ctx, cx, baseY, baseY - ph, crop.leafDark, 4);
    for (let i = 0; i < 4; i += 1) {
      const y = baseY - (ph * (i + 1)) / 5;
      leaf(ctx, cx, y, i % 2 ? -0.5 : Math.PI + 0.5, 20 * s * grow, i % 2 ? crop.leaf : crop.leafDark);
    }
    if (stage >= 2) {
      ctx.fillStyle = crop.fruitDark;
      ctx.beginPath(); ctx.ellipse(cx + 9 * s, baseY - ph * 0.45, 5 * s, 13 * s * grow, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.ellipse(cx + 8 * s, baseY - ph * 0.45, 4 * s, 11 * s * grow, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(cx + 9 * s, baseY - ph * 0.45, 6 * s, 5 * s, 0, Math.PI, 0); ctx.fill();
    }
  } else if (cropId === 'pumpkin') {
    for (let i = 0; i < 4; i += 1) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.6;
      leaf(ctx, cx, baseY - 6 * s, a, 20 * s * grow, i % 2 ? crop.leaf : crop.leafDark);
    }
    const r = 16 * s * grow;
    ctx.fillStyle = crop.fruitDark;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 8 * s, r + 2, r * 0.8 + 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(cx, baseY - 8 * s, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.fruitDark; ctx.lineWidth = 1.5;
    for (const dx of [-0.5, 0, 0.5]) {
      ctx.beginPath(); ctx.ellipse(cx, baseY - 8 * s, r * Math.abs(dx) * 0.9 + 2, r * 0.8, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    }
    ctx.fillStyle = crop.leafDark; ctx.fillRect(cx - 2 * s, baseY - 8 * s - r * 0.8 - 4 * s, 4 * s, 6 * s);
  } else if (cropId === 'sunflower') {
    stem(ctx, cx, baseY, baseY - ph, crop.leafDark, 4);
    leaf(ctx, cx, baseY - ph * 0.45, -0.7, 15 * s, crop.leaf);
    leaf(ctx, cx, baseY - ph * 0.6, Math.PI + 0.7, 15 * s, crop.leafDark);
    const r = 14 * s * grow;
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12;
      ellipse(ctx, cx + Math.cos(a) * r, baseY - ph - 4 * s + Math.sin(a) * r, 6 * s * grow, 3.5 * s * grow, a, crop.fruit);
    }
    ctx.fillStyle = crop.fruitDark;
    ctx.beginPath(); ctx.arc(cx, baseY - ph - 4 * s, Math.max(3, r * 0.7), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.3, baseY - ph - 4 * s + Math.sin(a) * r * 0.3, 1.5 * s, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Ripe crops glow gold and sparkle so "READY" reads at a glance.
  if (stage >= 4) {
    sparkle(ctx, cx - 16 * s, baseY - ph - 6 * s, 6 * s, time);
    sparkle(ctx, cx + 15 * s, baseY - ph * 0.6, 5 * s, time + 1.3);
  }
}

/** A weed: spiky grey-green tuft. */
export function drawWeed(ctx, cx, baseY, s) {
  ctx.strokeStyle = '#7a8a5a';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + i * 5 * s, baseY - 14 * s, cx + i * 8 * s, baseY - 22 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a6a42';
  ctx.beginPath(); ctx.arc(cx, baseY - 2 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
}

/** The scarecrow that guards the garden once bought. */
export function drawScarecrow(ctx, x, y, s, time) {
  const sway = Math.sin(time * 1.2) * 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -64 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-22 * s, -44 * s); ctx.lineTo(22 * s, -44 * s); ctx.stroke();
  // straw hat
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -62 * s, 16 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -64 * s, 8 * s, Math.PI, 0); ctx.fill();
  // face
  ctx.fillStyle = '#f2d8a0';
  ctx.beginPath(); ctx.arc(0, -54 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath(); ctx.arc(-3 * s, -55 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3 * s, -55 * s, 1.2 * s, 0, Math.PI * 2); ctx.fill();
  // patchwork shirt
  ctx.fillStyle = '#b65a3a';
  ctx.fillRect(-14 * s, -46 * s, 28 * s, 22 * s);
  ctx.fillStyle = '#4d7a4a';
  ctx.fillRect(-14 * s, -46 * s, 10 * s, 10 * s);
  ctx.fillRect(4 * s, -34 * s, 10 * s, 10 * s);
  ctx.restore();
}
