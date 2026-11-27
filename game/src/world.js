// Gobble Run's rules and state, with no drawing and no browser in it: Pip the
// turkey runs from Farmer Bramwell across three stages — the farmyard, the
// barn, the kitchen — jumping fences and ovens, dashing, hiding in haystacks
// and grabbing corn, while the farmer closes in behind. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the world knowing about screens.
import { ACTION_DASH, ACTION_JUMP } from './input.js';
import {
  CORN,
  ESCAPE_METERS,
  FARMER,
  GROUND_Y,
  KNIFE_THROW,
  LIVES,
  NEAR_MISS_POINTS,
  OBSTACLE,
  POINTS_PER_METER,
  STAGE_BONUS,
  STAGES,
  TURKEY,
  VIEW,
} from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_CRATE = 'crate';
export const KIND_OVEN = 'oven';
export const KIND_POT = 'pot';

export const EVENT_CORN = 1;
export const EVENT_HIT = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_OVER = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_STAGE = 32;
export const EVENT_NEAR_MISS = 64;
export const EVENT_HIDDEN = 128;
export const EVENT_EMERGED = 256;
export const EVENT_SPOTTED = 512;
export const EVENT_DASH = 1024;
export const EVENT_THROWN = 2048;

const PIXELS_PER_METER = 10;
const HIDE_MAX_SECONDS = 2.5;
const KNIFE_THROW_EVERY = [0, 3.4, 2.3];

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function obstacleSize(kind) {
  switch (kind) {
    case KIND_FENCE: return { width: OBSTACLE.fenceWidth, height: OBSTACLE.fenceHeight };
    case KIND_BALE: return { width: OBSTACLE.baleWidth, height: OBSTACLE.baleHeight };
    case KIND_PUMPKIN: return { width: OBSTACLE.pumpkinRadius * 2, height: OBSTACLE.pumpkinRadius * 2 };
    case KIND_CRATE: return { width: 48, height: 48 };
    case KIND_OVEN: return { width: OBSTACLE.ovenWidth, height: OBSTACLE.ovenHeight };
    case KIND_POT: return { width: OBSTACLE.potWidth, height: OBSTACLE.potHeight };
    default: return { width: 40, height: 40 };
  }
}

export function createWorld(random) {
  const turkey = {
    x: 215,
    y: GROUND_Y,
    width: TURKEY.width,
    height: TURKEY.height,
    vy: 0,
    grounded: true,
    coyote: 0,
    buffer: 0,
    dashTimer: 0,
    stamina: TURKEY.staminaMax,
    invulnerable: 0,
    hidden: false,
    hiddenTime: 0,
    burstTimer: 0,
  };

  const obstacles = [];
  for (let i = 0; i < 24; i += 1) {
    obstacles.push({ active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0, passed: false, bounce: 0 });
  }
  const corns = [];
  for (let i = 0; i < 24; i += 1) {
    corns.push({ active: false, x: 0, y: 0, width: CORN.size, height: CORN.size, phase: 0 });
  }
  const knives = [];
  for (let i = 0; i < 8; i += 1) {
    knives.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, width: OBSTACLE.knifeWidth, height: OBSTACLE.knifeHeight });
  }

  const state = {
    turkey,
    farmer: { gap: FARMER.startGap, searching: false, yellTimer: 4 },
    obstacles,
    corns,
    knives,
    distance: 0,
    score: 0,
    lives: LIVES,
    stageIndex: 0,
    elapsed: 0,
    spawnTimer: 1.2,
    cornTimer: 2.0,
    knifeTimer: 3.0,
    spotted: false,
    over: false,
    escaped: false,
  };

  function stage() {
    return STAGES[state.stageIndex];
  }

  function reset() {
    turkey.x = 215;
    turkey.y = GROUND_Y;
    turkey.vy = 0;
    turkey.grounded = true;
    turkey.coyote = 0;
    turkey.buffer = 0;
    turkey.dashTimer = 0;
    turkey.stamina = TURKEY.staminaMax;
    turkey.invulnerable = 0;
    turkey.hidden = false;
    turkey.hiddenTime = 0;
    turkey.burstTimer = 0;
    for (const o of obstacles) o.active = false;
    for (const c of corns) c.active = false;
    for (const k of knives) k.active = false;
    state.farmer.gap = FARMER.startGap;
    state.farmer.searching = false;
    state.farmer.yellTimer = 4;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.stageIndex = 0;
    state.elapsed = 0;
    state.spawnTimer = 1.2;
    state.cornTimer = 2.0;
    state.knifeTimer = 3.0;
    state.spotted = false;
    state.over = false;
    state.escaped = false;
  }

  function freeObstacle() {
    for (const o of obstacles) if (!o.active) return o;
    return null;
  }

  function spawnObstacle() {
    const current = stage();
    const kind = current.kinds[Math.floor(random() * current.kinds.length)];
    const slot = freeObstacle();
    if (!slot) return;
    const size = obstacleSize(kind);
    slot.active = true;
    slot.kind = kind;
    slot.width = size.width;
    slot.height = size.height;
    slot.x = VIEW.width + 40;
    slot.y = GROUND_Y - size.height;
    slot.passed = false;
    slot.bounce = random() * Math.PI * 2;
  }

  function spawnCornArc() {
    const baseX = VIEW.width + 60 + random() * 120;
    const baseY = GROUND_Y - 120 - random() * 60;
    let placed = 0;
    for (const c of corns) {
      if (placed >= 3) break;
      if (c.active) continue;
      c.active = true;
      c.x = baseX + placed * 36;
      c.y = baseY - Math.sin((placed / 2) * Math.PI) * 34;
      c.phase = random() * Math.PI * 2;
      placed += 1;
    }
  }

  function throwKnife() {
    const slot = knives.find((k) => !k.active);
    if (!slot) return false;
    const farmerX = turkey.x - state.farmer.gap;
    slot.active = true;
    slot.x = farmerX + 30;
    slot.y = GROUND_Y - 120;
    slot.vx = -(stage().speed + 190);
    slot.vy = -KNIFE_THROW.arc;
    return true;
  }

  function hurt(events, cause) {
    if (turkey.invulnerable > 0 || turkey.hidden) return events;
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerableSeconds;
    if (cause === 'knife') state.farmer.gap = Math.max(20, state.farmer.gap - FARMER.knifeGain);
    else state.farmer.gap = Math.max(20, state.farmer.gap - FARMER.stumbleGain);
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `actions` is the input bit field for this step; `hideHeld`
   * is true while the player holds the hide key. With `harmless` set (the title
   * screen's backdrop) the world scrolls but nothing can hurt the turkey and
   * nothing scores.
   */
  function step(dt, actions, hideHeld, harmless) {
    // A finished run stays finished: no more hits after the end screen.
    if (state.over || state.escaped) return 0;
    let events = 0;
    state.elapsed += dt;
    const current = stage();

    // Stage changes are announced once, with a bonus for surviving the last one.
    const nextIndex = STAGES.findIndex((s) => state.distance >= s.from && state.distance < s.to);
    if (nextIndex !== -1 && nextIndex !== state.stageIndex) {
      state.stageIndex = nextIndex;
      if (!harmless) {
        state.score += STAGE_BONUS;
        events |= EVENT_STAGE;
      }
    }

    // Hiding: only tucked against a haystack, on the ground, holding the key.
    const nearBale = obstacles.some(
      (o) => o.active && o.kind === KIND_BALE && Math.abs(o.x + o.width / 2 - (turkey.x + turkey.width / 2)) < 70,
    );
    if (!turkey.hidden && hideHeld && nearBale && turkey.grounded && !harmless) {
      turkey.hidden = true;
      turkey.hiddenTime = 0;
      state.farmer.searching = true;
      events |= EVENT_HIDDEN;
    }
    if (turkey.hidden) {
      turkey.hiddenTime += dt;
      state.farmer.gap = Math.min(260, state.farmer.gap + FARMER.hideLossPerSecond * dt);
      turkey.stamina = Math.min(TURKEY.staminaMax, turkey.stamina + TURKEY.hideRegen * dt);
      if (!hideHeld || turkey.hiddenTime >= HIDE_MAX_SECONDS) {
        turkey.hidden = false;
        turkey.burstTimer = 0.5;
        state.farmer.searching = false;
        events |= EVENT_EMERGED;
      }
    }

    // Speed: the stage's pace, plus a dash burst or the burst after hiding.
    let scroll = current.speed;
    if (turkey.dashTimer > 0) scroll += TURKEY.dashSpeed;
    if (turkey.burstTimer > 0) scroll += 130;
    if (turkey.hidden) scroll = 0;

    // Jump: buffered input, a short coyote window after leaving the ground.
    if (actions & ACTION_JUMP) turkey.buffer = TURKEY.bufferSeconds;
    else turkey.buffer = Math.max(0, turkey.buffer - dt);
    if (turkey.grounded) turkey.coyote = TURKEY.coyoteSeconds;
    else turkey.coyote = Math.max(0, turkey.coyote - dt);
    if (turkey.buffer > 0 && turkey.coyote > 0 && !turkey.hidden) {
      turkey.vy = -TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.coyote = 0;
      turkey.buffer = 0;
    }

    // Dash: costs stamina, shoves the farmer back, dodges knives.
    if ((actions & ACTION_DASH) && turkey.dashTimer <= 0 && turkey.stamina >= TURKEY.dashCost && !turkey.hidden) {
      turkey.dashTimer = TURKEY.dashSeconds;
      turkey.stamina -= TURKEY.dashCost;
      turkey.invulnerable = Math.max(turkey.invulnerable, TURKEY.dashSeconds + 0.1);
      state.farmer.gap = Math.min(260, state.farmer.gap + FARMER.dashShove);
      events |= EVENT_DASH;
    }
    turkey.dashTimer = Math.max(0, turkey.dashTimer - dt);
    turkey.burstTimer = Math.max(0, turkey.burstTimer - dt);
    turkey.stamina = Math.min(TURKEY.staminaMax, turkey.stamina + TURKEY.staminaRegen * dt);
    turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // Gravity and the ground.
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y) {
      turkey.y = GROUND_Y;
      turkey.vy = 0;
      turkey.grounded = true;
    } else if (turkey.vy !== 0) {
      turkey.grounded = false;
    }

    // Distance and score tick with the scroll.
    if (!harmless && !turkey.hidden) {
      const meters = (scroll * dt) / PIXELS_PER_METER;
      state.distance += meters;
      state.score += meters * POINTS_PER_METER;
    }

    // The farmer never stops: he gains ground slowly, faster as the run goes on.
    if (!harmless && !turkey.hidden) {
      state.farmer.gap -= (FARMER.baseGain + FARMER.gainPerMeter * state.distance) * dt;
      if (state.farmer.gap <= 45 && !state.spotted) {
        state.spotted = true;
        events |= EVENT_SPOTTED;
      } else if (state.farmer.gap > 70) {
        state.spotted = false;
      }
      state.farmer.yellTimer -= dt;
      if (state.farmer.yellTimer <= 0 && state.farmer.gap < 130) {
        state.farmer.yellTimer = 5 + random() * 3;
        events |= EVENT_SPOTTED;
      }
    }

    // Spawning ahead of the turkey.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer = current.spawnGap[0] + random() * (current.spawnGap[1] - current.spawnGap[0]);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCornArc();
      state.cornTimer = 2.0 + random() * 1.8;
    }
    if (!harmless && state.stageIndex >= 1) {
      state.knifeTimer -= dt;
      if (state.knifeTimer <= 0) {
        if (state.farmer.gap < 230 && throwKnife()) events |= EVENT_THROWN;
        state.knifeTimer = KNIFE_THROW_EVERY[state.stageIndex] + random() * 0.8;
      }
    }

    // Obstacles roll in from the right; pumpkins roll a little faster.
    for (const o of obstacles) {
      if (!o.active) continue;
      o.x -= scroll * dt;
      if (o.kind === KIND_PUMPKIN) {
        o.x -= 55 * dt;
        o.bounce += dt * 9;
      }
      if (o.x + o.width < -60) {
        o.active = false;
        continue;
      }
      if (harmless || turkey.hidden) continue;
      const box = { x: turkey.x + 8, y: turkey.y - turkey.height, width: turkey.width - 16, height: turkey.height };
      const obstacleBox = { x: o.x, y: o.y, width: o.width, height: o.height };
      if (overlaps(box, obstacleBox)) {
        o.active = false;
        events = hurt(events, 'obstacle');
        if (state.over) return events;
        continue;
      }
      // A clean jump over an obstacle, close enough to feel, is a near miss.
      if (!o.passed && o.x + o.width < turkey.x) {
        o.passed = true;
        if (!turkey.grounded && Math.abs(turkey.y - GROUND_Y) > 40) {
          state.score += NEAR_MISS_POINTS;
          events |= EVENT_NEAR_MISS;
        }
      }
    }

    // Corn bobs as it drifts in; grabbing it pushes the farmer back.
    for (const c of corns) {
      if (!c.active) continue;
      c.x -= scroll * dt;
      c.phase += dt * 5;
      if (c.x + c.width < -40) {
        c.active = false;
        continue;
      }
      if (harmless || turkey.hidden) continue;
      const box = { x: turkey.x, y: turkey.y - turkey.height, width: turkey.width, height: turkey.height };
      const cornBox = { x: c.x, y: c.y + Math.sin(c.phase) * 4, width: c.width, height: c.height };
      if (overlaps(box, cornBox)) {
        c.active = false;
        state.score += CORN.points;
        state.farmer.gap = Math.min(260, state.farmer.gap + FARMER.cornLoss);
        events |= EVENT_CORN;
      }
    }

    // Thrown knives arc from the farmer toward the turkey.
    for (const k of knives) {
      if (!k.active) continue;
      k.vy += 900 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (k.x < -60 || k.y > GROUND_Y + 20) {
        k.active = false;
        continue;
      }
      if (harmless || turkey.hidden) continue;
      const box = { x: turkey.x + 6, y: turkey.y - turkey.height, width: turkey.width - 12, height: turkey.height };
      if (overlaps(box, k)) {
        k.active = false;
        events = hurt(events, 'knife');
        if (state.over) return events;
      }
    }

    // Caught: the farmer's hand closes on the turkey.
    if (!harmless && state.farmer.gap <= FARMER.catchGap) {
      state.lives -= 1;
      state.farmer.gap = FARMER.respawnGap;
      turkey.invulnerable = TURKEY.invulnerableSeconds;
      events |= EVENT_CAUGHT;
      if (state.lives <= 0) {
        state.over = true;
        events |= EVENT_OVER;
        return events;
      }
    }

    // Escaped: a thousand metres, out of the kitchen window.
    if (!harmless && state.distance >= ESCAPE_METERS) {
      state.distance = ESCAPE_METERS;
      state.escaped = true;
      events |= EVENT_ESCAPED;
    }

    return events;
  }

  reset();
  return { state, reset, step, stage };
}
