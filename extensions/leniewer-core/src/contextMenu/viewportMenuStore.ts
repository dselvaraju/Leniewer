/** Tiny store so a cornerstone click command can open the React viewport menu. */
export type ViewportMenuState = { x: number; y: number; viewportId: string } | null;

let state: ViewportMenuState = null;
const listeners = new Set<(s: ViewportMenuState) => void>();

export const viewportMenuStore = {
  get: () => state,
  open(next: NonNullable<ViewportMenuState>) {
    state = next;
    listeners.forEach(l => l(state));
  },
  close() {
    if (!state) return;
    state = null;
    listeners.forEach(l => l(state));
  },
  subscribe(l: (s: ViewportMenuState) => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

/**
 * Right-button gesture tracking. A right-drag is zoom, so the menu may only
 * open for a press and release that stayed within a few pixels. Browsers
 * differ on when they fire contextmenu (Linux on mousedown, Windows on
 * mouseup), so this checks the gesture itself instead of trusting event order.
 */
const SLOP_PX = 4;
const gesture = { down: false, x: 0, y: 0, moved: false };

if (typeof window !== 'undefined') {
  window.addEventListener(
    'mousedown',
    e => {
      if (e.button !== 2) return;
      Object.assign(gesture, { down: true, x: e.clientX, y: e.clientY, moved: false });
    },
    true
  );
  window.addEventListener(
    'mousemove',
    e => {
      if (gesture.down && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > SLOP_PX) {
        gesture.moved = true;
      }
    },
    true
  );
  window.addEventListener(
    'mouseup',
    e => {
      if (e.button !== 2) return;
      if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > SLOP_PX) gesture.moved = true;
      gesture.down = false;
    },
    true
  );
}

/** Runs `open` once the right button is released, only if it was a click, not a drag. */
export function whenRightClickReleased(open: () => void) {
  if (!gesture.down) {
    if (!gesture.moved) open();
    return;
  }
  const onUp = (e: MouseEvent) => {
    if (e.button !== 2) return;
    window.removeEventListener('mouseup', onUp);
    // The capture listener above ran first and has the final movement state.
    if (!gesture.moved) open();
  };
  window.addEventListener('mouseup', onUp);
}
