// Keyboard and mouse input, read once per frame. Keys: arrows or WASD to shuffle left and
// right, Space / W / Up to jump, S / Down to duck and hide, P or Escape to pause, Enter or
// Space to confirm on menus. Mouse: click (or tap) jumps, holding the button ducks, clicking a
// menu confirms. Actions are edge-triggered and consumed once, so a held key never double-fires.

export const ACTION_JUMP = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const JUMP_KEYS = new Set(['Space', 'KeyW', 'ArrowUp']);
const DUCK_KEYS = new Set(['KeyS', 'ArrowDown']);
const LEFT_KEYS = new Set(['KeyA', 'ArrowLeft']);
const RIGHT_KEYS = new Set(['KeyD', 'ArrowRight']);

export function createInput(canvas) {
  const heldKeys = new Set();
  const pressedKeys = new Set();
  let mouseHeld = false;
  let mouseClicked = false;
  let blur = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    heldKeys.add(event.code);
    pressedKeys.add(event.code);
    if (JUMP_KEYS.has(event.code) || DUCK_KEYS.has(event.code) || event.code === 'Space') event.preventDefault();
  }
  function onKeyUp(event) {
    heldKeys.delete(event.code);
  }
  function onMouseDown(event) {
    event.preventDefault();
    mouseHeld = true;
    mouseClicked = true;
  }
  function onMouseUp() {
    mouseHeld = false;
  }
  function onBlur() {
    blur = true;
    heldKeys.clear();
    mouseHeld = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('touchstart', onMouseDown, { passive: false });
  window.addEventListener('touchend', onMouseUp);

  /** -1 left, +1 right, 0 still, from the keys held this frame. */
  function direction() {
    let value = 0;
    for (const code of heldKeys) {
      if (LEFT_KEYS.has(code)) value -= 1;
      if (RIGHT_KEYS.has(code)) value += 1;
    }
    return Math.max(-1, Math.min(1, value));
  }

  /** True while the duck key or the mouse button is held. */
  function ducking() {
    return mouseHeld || [...heldKeys].some((code) => DUCK_KEYS.has(code));
  }

  /** Edge-triggered actions since the last call; clears them. */
  function takeActions() {
    let actions = 0;
    for (const code of pressedKeys) {
      if (JUMP_KEYS.has(code)) actions |= ACTION_JUMP;
      if (code === 'Enter' || code === 'Space') actions |= ACTION_CONFIRM;
      if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
      if (code === 'KeyM') actions |= ACTION_MUTE;
    }
    if (mouseClicked) {
      actions |= ACTION_JUMP | ACTION_CONFIRM;
      mouseClicked = false;
    }
    pressedKeys.clear();
    return actions;
  }

  /** True once when the window lost focus (the game pauses on it). */
  function takeBlur() {
    const value = blur;
    blur = false;
    return value;
  }

  return { direction, ducking, takeActions, takeBlur };
}
