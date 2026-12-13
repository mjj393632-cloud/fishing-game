// Seeded randomness so a lake, a day and a screenshot can repeat exactly.
// A tiny mulberry32 generator: fast, dependency-free, good enough for fish.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    // Weighted choice over [{ item, weight }]; weights need not sum to 1.
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += Math.max(0, e.weight);
      if (total <= 0) return entries[0] ? entries[0].item : null;
      let roll = next() * total;
      for (const e of entries) {
        roll -= Math.max(0, e.weight);
        if (roll <= 0) return e.item;
      }
      return entries[entries.length - 1].item;
    },
  };
}

// Turn a word seed from the address bar (?seed=dusk) into a number.
export function seedFromWord(word) {
  let h = 2166136261;
  const text = String(word || "duskline");
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function smooth(t) { return t * t * (3 - 2 * t); }
