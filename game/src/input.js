// Keyboard and mouse input, reduced to a small set of actions the game reads
// once per step. Space / Up / W / click jumps, Shift / Down / S dashes, Down
// near a haystack hides, P pauses, M mutes, R restarts, Enter confirms.
export const ACTION_JUMP = 1;
export const ACTION_DASH = 2;
export const ACTION_HIDE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;
export const ACTION_RESTART = 64;
export const ACTION_CLICK = 128;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'ArrowDown', 'KeyS']);
const HIDE_KEYS = new Set(['ArrowDown', 'KeyS']);
const CONFIRM_KEYS = new Set(['Enter', 'NumpadEnter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);
const RESTART_KEYS = new Set(['KeyR']);

export function createInput(canvas, onFirstGesture) {
  const held = new Set();
  let queued = 0;
  let hideHeld = false;
  let gestured = false;
  const clickPoint = { x: 0, y: 0 };

  function gesture() {
    if (gestured) return;
    gestured = true;
    if (onFirstGesture) onFirstGesture();
  }

  function keyDown(event) {
    if (event.repeat) return;
    gesture();
    held.add(event.code);
    if (JUMP_KEYS.has(event.code)) queued |= ACTION_JUMP;
    if (DASH_KEYS.has(event.code)) queued |= ACTION_DASH;
    if (CONFIRM_KEYS.has(event.code)) queued |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(event.code)) queued |= ACTION_PAUSE;
    if (MUTE_KEYS.has(event.code)) queued |= ACTION_MUTE;
    if (RESTART_KEYS.has(event.code)) queued |= ACTION_RESTART;
    if (JUMP_KEYS.has(event.code) || DASH_KEYS.has(event.code)) event.preventDefault();
  }

  function keyUp(event) {
    held.delete(event.code);
  }

  function pointerDown(event) {
    gesture();
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 960;
    const y = ((event.clientY - rect.top) / rect.height) * 540;
    queued |= ACTION_JUMP;
    queued |= ACTION_CLICK; // The click's coordinates ride along in clickPoint.
    clickPoint.x = x;
    clickPoint.y = y;
    event.preventDefault();
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);

  return {
    // Actions pressed since the last read, then cleared.
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    // True while the player holds the hide key.
    isHiding() {
      for (const code of HIDE_KEYS) if (held.has(code)) return true;
      return hideHeld;
    },
    setHideHeld(value) {
      hideHeld = value;
    },
    lastClick() {
      return clickPoint;
    },
  };
}
