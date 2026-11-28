// Keyboard and pointer input. The world is stepped at a fixed rate, so presses are buffered:
// a jump pressed between steps is handed to the next step exactly once, never lost, never doubled.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);

export function createInput(canvas) {
  const held = new Set();
  let jumpQueued = false;
  let actions = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    if (JUMP_KEYS.has(event.code)) {
      jumpQueued = true;
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (DUCK_KEYS.has(event.code)) {
      held.add('duck');
      event.preventDefault();
    } else if (event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_RESTART;
    }
  }

  function onKeyUp(event) {
    if (DUCK_KEYS.has(event.code)) held.delete('duck');
  }

  function onPointerDown(event) {
    // A press in the lower third of the field ducks; anywhere else jumps (and confirms menus).
    const rect = canvas.getBoundingClientRect();
    const y = (event.clientY - rect.top) / rect.height;
    if (y > 0.72) held.add('duck');
    else {
      jumpQueued = true;
      actions |= ACTION_CONFIRM;
    }
  }

  function onPointerUp() {
    held.delete('duck');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    /** The control for one fixed step: a queued jump (consumed) and whether duck is held. */
    control() {
      const jumpPressed = jumpQueued;
      jumpQueued = false;
      return { jumpPressed, duck: held.has('duck') };
    },
    /** Menu actions since the last call (confirm, pause, restart), consumed by reading. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
