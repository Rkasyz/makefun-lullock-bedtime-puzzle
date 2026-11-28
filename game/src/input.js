// Keyboard and pointer input. Held keys steer the ring; one-shot presses (settle,
// begin again) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Dragging sideways
// turns the ring; a short tap without a drag counts as a settle press.

export const ACTION_CONFIRM = 1;
export const ACTION_AGAIN = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const AGAIN = new Set(['KeyR']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  let dragTotal = 0;
  let dragging = false;
  let downX = 0;
  let downTime = 0;
  let lastX = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (AGAIN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_AGAIN;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
  });

  target.addEventListener('pointerdown', (event) => {
    dragging = true;
    dragTotal = 0;
    downX = event.clientX;
    lastX = event.clientX;
    downTime = performance.now();
  });
  window.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    dragTotal += event.clientX - lastX;
    lastX = event.clientX;
  });
  window.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    const quick = performance.now() - downTime < 350;
    if (Math.abs(dragTotal) < 6 && quick) actions |= ACTION_CONFIRM;
  });

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The sideways drag since the last call, in pixels; taking it clears it. */
    takeDrag() {
      const taken = dragTotal;
      dragTotal = 0;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
