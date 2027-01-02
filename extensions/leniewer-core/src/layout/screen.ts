import { useSyncExternalStore } from 'react';
import { fromOldLayout, Screen, SMALL_UNDER, STRIP, stripWidth } from './screenMath';

const KEY = 'leniewer.screen.v2';
const OLD_KEY = 'leniewer.layout.v1';
const DEFAULTS: Screen = { strip: null, stripW: STRIP.wide, card: false, cardW: null, cardTab: 'findings' };

function read(): Screen {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return { ...DEFAULTS, ...JSON.parse(saved) };
    return { ...DEFAULTS, ...fromOldLayout(JSON.parse(localStorage.getItem(OLD_KEY) ?? 'null')) };
  } catch {
    return { ...DEFAULTS };
  }
}

let current: Screen | undefined;
const listeners = new Set<() => void>();

export const screen = {
  get: () => (current ??= read()),
  set(patch: Partial<Screen>) {
    current = { ...screen.get(), ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      // Not remembered in private windows.
    }
    listeners.forEach(l => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};

export const useScreen = () => useSyncExternalStore(screen.subscribe, screen.get);

const onResize = (l: () => void) => {
  window.addEventListener('resize', l);
  return () => window.removeEventListener('resize', l);
};
export const useWindowWidth = () => useSyncExternalStore(onResize, () => window.innerWidth);

/** Not remembered: the focus view, and the one panel open in a small window. */
export type View = { focus: boolean; drawer: 'strip' | 'card' | null };
let view: View = { focus: false, drawer: null };
export const viewNow = {
  get: () => view,
  set(patch: Partial<View>) {
    view = { ...view, ...patch };
    listeners.forEach(l => l());
  },
};
export const useView = () => useSyncExternalStore(screen.subscribe, viewNow.get);

const small = () => window.innerWidth < SMALL_UNDER;
/** Asking for a panel brings the panels back. */
const openDrawer = (drawer: 'strip' | 'card') => viewNow.set({ focus: false, drawer: !view.focus && view.drawer === drawer ? null : drawer });

export const toggleStrip = () => {
  if (small()) return openDrawer('strip');
  if (view.focus) return viewNow.set({ focus: false });
  const now = stripWidth(screen.get(), window.innerWidth);
  screen.set({ strip: now === STRIP.narrow ? 'wide' : 'narrow' });
};
export const toggleCard = () => {
  if (small()) return openDrawer('card');
  screen.set({ card: view.focus || !screen.get().card });
  viewNow.set({ focus: false });
};
export const openCardOn = (cardTab: string) => {
  screen.set(small() ? { cardTab } : { card: true, cardTab });
  viewNow.set({ focus: false, drawer: small() ? 'card' : view.drawer });
};
export const toggleFocus = () => viewNow.set({ focus: !view.focus, drawer: null });

/** The line on top with the patient's name, where the window is too small for the column. Nothing may cover it. */
export const lineHeight = () => document.querySelector('.lw-line')?.getBoundingClientRect().bottom ?? 0;
