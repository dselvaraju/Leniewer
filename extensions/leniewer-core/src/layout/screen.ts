import { useSyncExternalStore } from 'react';
import { fromOldLayout, Screen, STRIP, stripWidth } from './screenMath';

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

export const toggleStrip = () => {
  const now = stripWidth(screen.get(), window.innerWidth);
  screen.set({ strip: now === STRIP.narrow ? 'wide' : 'narrow' });
};
export const toggleCard = () => screen.set({ card: !screen.get().card });
