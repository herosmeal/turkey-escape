// A tiny seeded random number generator (mulberry32) so the same seed always deals the same
// farm: the same obstacles, corn and knife throws in the same order.

/** Create a generator from an unsigned 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** A float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** A float in [min, max). */
    range(min, max) {
      return min + (max - min) * this.next();
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Pick one entry of `items`. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
    /** True with probability `p`. */
    chance(p) {
      return this.next() < p;
    },
  };
}
