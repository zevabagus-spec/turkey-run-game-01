// The screenshot scenes behind ?shot=title|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot, so the frame is what a real game looks like
// and the same seed always gives the same frame. The end scene uses a clumsy
// pilot that never jumps, so it is caught the way a hurried player is.
import { STEP } from './config.js';
import { ACTION_DASH, ACTION_JUMP } from './input.js';
import { EVENT_ESCAPED, EVENT_OVER } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 300;
const KITCHEN_TARGET_METERS = 720;

/** The nearest solid obstacle ahead of the turkey, or null. */
function nearestObstacle(state) {
  let nearest = null;
  for (const o of state.obstacles) {
    if (!o.active) continue;
    if (o.x + o.width < state.turkey.x) continue;
    if (nearest === null || o.x < nearest.x) nearest = o;
  }
  return nearest;
}

/**
 * A decent pilot: jump when an obstacle is close enough to clear, dash when
 * the farmer is breathing down the turkey's neck.
 */
function autopilot(state) {
  const turkey = state.turkey;
  let actions = 0;
  const obstacle = nearestObstacle(state);
  if (obstacle && turkey.grounded) {
    // Jump late, when the obstacle is close: the leap is long, so an early
    // jump lands the turkey on top of what it tried to clear.
    const gap = obstacle.x - (turkey.x + turkey.width);
    if (gap < 78) actions |= ACTION_JUMP;
  }
  if (state.farmer.gap < 42 && turkey.stamina >= 40) actions |= ACTION_DASH;
  return actions;
}

/** A clumsy pilot: it never jumps and never dashes, so it gets caught. */
function clumsyPilot() {
  return 0;
}

function runFor(world, seconds, pilot, harmless) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, pilot(world.state), false, harmless);
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, autopilot, false);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'kitchen') {
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      world.step(STEP, autopilot(world.state), false, false);
      if (world.state.distance >= KITCHEN_TARGET_METERS) break;
    }
    runFor(world, 3, autopilot, false);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runFor(world, END_LIMIT_SECONDS, clumsyPilot, false);
    return { screen: world.state.lives <= 0 ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'escaped') {
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      const events = world.step(STEP, autopilot(world.state), false, false);
      if (events & EVENT_ESCAPED) break;
      if (events & EVENT_OVER) break;
    }
    return { screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_PLAY };
  }
  runFor(world, TITLE_SECONDS, () => 0, true);
  return { screen: SCREEN_TITLE };
}
