// Gobble Run — tuning constants. One place for every number the world and the
// renderer agree on, so balancing is editing here and nowhere else.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 452;
export const TURKEY_X = 215;
export const ESCAPE_METERS = 1000;
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-run-best';

// The turkey: a plump bird that runs, jumps and dashes. Jump is a single leap
// with a short coyote window and an input buffer, so a narrow escape stays fair.
export const TURKEY = {
  width: 58,
  height: 46,
  jumpVelocity: 900,
  gravity: 2050,
  coyoteSeconds: 0.12,
  bufferSeconds: 0.12,
  dashSpeed: 620,
  dashSeconds: 0.22,
  dashCost: 34,
  staminaMax: 100,
  staminaRegen: 26,
  hideRegen: 60,
  invulnerableSeconds: 1.6,
};

// Farmer Bramwell: he never stops. His gap behind the turkey is the real timer.
export const FARMER = {
  width: 64,
  height: 92,
  startGap: 150,
  catchGap: 6,
  respawnGap: 170,
  baseGain: 5,
  gainPerMeter: 0.008,
  stumbleGain: 46,
  knifeGain: 30,
  cornLoss: 9,
  dashShove: 34,
  hideLossPerSecond: 26,
};

// What a run is made of: fences to jump, pumpkins to jump or dash through,
// haystacks to hide in, corn to grab, and knives the farmer throws.
export const OBSTACLE = {
  fenceWidth: 26,
  fenceHeight: 54,
  baleWidth: 50,
  baleHeight: 52,
  pumpkinRadius: 20,
  ovenWidth: 56,
  ovenHeight: 58,
  potWidth: 56,
  potHeight: 40,
  knifeWidth: 34,
  knifeHeight: 10,
};

export const CORN = { size: 26, points: 50 };
export const KNIFE_THROW = { speed: 430, arc: 150 };

// Three legs of one escape. Each stage changes the scenery, the obstacles and
// the pace, and the farmer gets a little faster in each.
export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 333,
    speed: 235,
    sky: ['#ffd9a0', '#ffb46b'],
    ground: '#8a5a2b',
    grass: '#7fae4c',
    spawnGap: [1.35, 2.1],
    kinds: ['fence', 'bale', 'pumpkin'],
  },
  {
    name: 'The Barn',
    from: 333,
    to: 666,
    speed: 268,
    sky: ['#e8a06a', '#c97e4a'],
    ground: '#6e4522',
    grass: '#8a7a3a',
    spawnGap: [1.15, 1.8],
    kinds: ['fence', 'bale', 'pumpkin', 'crate'],
  },
  {
    name: 'The Kitchen',
    from: 666,
    to: 1000,
    speed: 300,
    sky: ['#f7c873', '#e09a52'],
    ground: '#7a4a28',
    grass: '#a8873f',
    spawnGap: [1.0, 1.6],
    kinds: ['oven', 'pot', 'fence'],
  },
];

export const LIVES = 3;
export const POINTS_PER_METER = 10;
export const STAGE_BONUS = 250;
export const NEAR_MISS_POINTS = 25;
