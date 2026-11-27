// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, caught and escaped.
//
// ?seed=N fixes the run's random pattern. ?shot=title|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_CAUGHT,
  EVENT_CORN,
  EVENT_DASH,
  EVENT_ESCAPED,
  EVENT_HIDDEN,
  EVENT_HIT,
  EVENT_OVER,
  EVENT_SPOTTED,
  EVENT_STAGE,
  EVENT_THROWN,
  createWorld,
} from './world.js';
import { createSoundBank } from './audio.js';
import {
  ACTION_CLICK,
  ACTION_CONFIRM,
  ACTION_JUMP,
  ACTION_MUTE,
  ACTION_PAUSE,
  ACTION_RESTART,
  createInput,
} from './input.js';
import {
  SCREEN_ESCAPED,
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sounds = createSoundBank();
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.state.score);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, () => sounds.unlock());
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sounds.startMelody();
    sounds.gobble();
    announce('Playing. Three feathers. Run one thousand metres.');
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    sounds.stopMelody();
    if (escaped) sounds.escaped();
    else sounds.caught();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(
      escaped
        ? `Escaped! Score ${Math.floor(world.state.score)}. Best ${Math.floor(best)}.`
        : `Caught. Score ${Math.floor(world.state.score)}. Best ${Math.floor(best)}.`,
    );
  }

  function handleEvents(events) {
    if (events & EVENT_CORN) sounds.corn();
    if (events & EVENT_HIT) sounds.thud();
    if (events & EVENT_CAUGHT) sounds.farmerYell();
    if (events & EVENT_SPOTTED) sounds.farmerYell();
    if (events & EVENT_STAGE) sounds.stageClear();
    if (events & EVENT_DASH) sounds.dash();
    if (events & EVENT_THROWN) sounds.knifeWhizz();
    if (events & EVENT_HIDDEN) announce('Hidden in the hay. The farmer is searching.');
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_OVER) endGame(false);
  }

  function stepGame(actions) {
    const wasGrounded = world.state.turkey.grounded;
    const events = world.step(STEP, actions, input.isHiding(), false);
    if ((actions & ACTION_JUMP) && wasGrounded && !world.state.turkey.grounded) sounds.jump();
    handleEvents(events);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      sounds.setMuted(!sounds.isMuted());
      if (sounds.isMuted()) sounds.stopMelody();
      else if (screen === SCREEN_PLAY) sounds.startMelody();
      return;
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_ESCAPED)) {
      startGame();
      return;
    }
    if (actions & (ACTION_CONFIRM | ACTION_CLICK) && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      sounds.stopMelody();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_CLICK) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      sounds.startMelody();
      announce('Playing.');
    }
    if (screen === SCREEN_PLAY) stepGame(actions);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (screen === SCREEN_TITLE) {
          handleActions();
          if (screen === SCREEN_TITLE) world.step(STEP, 0, false, true);
        } else {
          handleActions();
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      handleActions();
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch
  // the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      sounds.stopMelody();
      announce('Paused.');
    }
  });

  announce('Gobble Run. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
