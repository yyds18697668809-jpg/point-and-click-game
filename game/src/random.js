// Wick & Tide — a tiny seeded random, so dust, rain and the lamp's
// flicker are the same every run for the same seed, and the game never
// reads the clock to decide anything it shows.

// mulberry32: small, fast, deterministic for a 32-bit seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A hand-drawn wobble: the same jitter for the same (seed, index),
// so a painted line never shivers between frames.
export function wobble(seed, index, amount) {
  const r = mulberry32((seed * 2654435761 + index * 40503) >>> 0);
  return (r() - 0.5) * 2 * amount;
}
