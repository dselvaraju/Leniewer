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
