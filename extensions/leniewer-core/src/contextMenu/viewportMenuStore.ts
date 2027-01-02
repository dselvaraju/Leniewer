export type ViewportMenu = {
  show: 'ring' | 'list' | 'compare';
  /** Where it was asked for. */
  x: number;
  y: number;
  viewportId: string;
  by: 'mouse' | 'touch' | 'key';
  /** The finger of the long press is still down. */
  held?: boolean;
};

let state: ViewportMenu | null = null;
const listeners = new Set<() => void>();
const set = (next: ViewportMenu | null) => {
  if (next === state) return;
  state = next;
  listeners.forEach(l => l());
};

/** The one menu that is open on an image. */
export const viewportMenuStore = {
  get: () => state,
  open: (next: ViewportMenu) => set(next),
  change: (patch: Partial<ViewportMenu>) => state && set({ ...state, ...patch }),
  close: () => set(null),
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};
