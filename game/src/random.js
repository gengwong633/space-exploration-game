// Seeded randomness for Starlight Survey: one small generator, one job —
// turn a seed into the same star map on every machine, every run.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from `rng`. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** An integer in [min, max] from `rng`. */
export function rangeInt(rng, min, max) {
  return Math.floor(range(rng, min, max + 1));
}

/** One element of `items`, picked by `rng`. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
