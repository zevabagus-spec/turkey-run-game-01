// A tiny seeded random generator (mulberry32) so a run can be replayed exactly
// from one number. Screenshots and playtests use ?seed=N for the same world.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one entry of a weighted table: [[weight, value], ...].
export function pickWeighted(random, table) {
  let total = 0;
  for (const [weight] of table) total += weight;
  let roll = random() * total;
  for (const [weight, value] of table) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return table[table.length - 1][1];
}
