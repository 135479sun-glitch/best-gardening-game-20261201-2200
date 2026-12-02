// Seeded randomness for Wrenhollow Garden: one tiny deterministic generator
// (mulberry32) so a screenshot scene and a fresh game always play the same
// way from the same seed. Nothing here touches Math.random, so replays are
// exact.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] inclusive from a seeded rng. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** True with probability p (0..1) from a seeded rng. */
export function chance(rng, p) {
  return rng() < p;
}

/** Pick one element of an array from a seeded rng. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Shuffle a copy of an array with a seeded rng (Fisher-Yates). */
export function shuffled(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
