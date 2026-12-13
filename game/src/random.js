// Seeded RNG (mulberry32, written from the algorithm's definition): the same seed
// always deals the same rolls, so staged screenshots and replays are deterministic.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    nextInt(n) {
      return Math.floor(this.next() * n);
    },
    // A 1..100 roll for hit checks: roll <= chance means a hit.
    roll100() {
      return 1 + Math.floor(this.next() * 100);
    },
    // Pick one entry of an array, uniformly.
    pick(array) {
      return array[this.nextInt(array.length)];
    },
  };
}
