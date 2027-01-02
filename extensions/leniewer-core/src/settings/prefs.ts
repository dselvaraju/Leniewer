/**
 * Per-user Leniewer preferences, kept in localStorage on this workstation.
 * Applied immediately where possible (CSS classes on <body>).
 */
export type DateRangePref = 'today' | '3d' | '7d' | '30d' | 'all';

export interface LeniewerPrefs {
  /** Worklist date filter on open; undefined = site default from app config. */
  worklistRange?: DateRangePref;
  /** Corner text on images (identity, series, W/L). */
  cornerText: boolean;
  /** Tool names under the icons of the dock. */
  ribbonLabels: boolean;
  /** Tools of the ring, clockwise from the top; undefined = the usual six. */
  ring?: string[];
}

const KEY = 'leniewer.prefs.v1';
const DEFAULTS: LeniewerPrefs = { cornerText: true, ribbonLabels: true };
const listeners = new Set<(p: LeniewerPrefs) => void>();

function read(): LeniewerPrefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

let current = typeof localStorage !== 'undefined' ? read() : { ...DEFAULTS };

export function applyPrefsToDocument(p: LeniewerPrefs = current) {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('leniewer-no-corner-text', !p.cornerText);
  document.body.classList.toggle('lw-no-tool-names', !p.ribbonLabels);
}

export const prefs = {
  get: () => current,
  defaults: (): LeniewerPrefs => ({ ...DEFAULTS }),
  /** Replace all preferences (Save in Settings), so cleared fields stay cleared. */
  replace(next: LeniewerPrefs) {
    current = { ...DEFAULTS, ...next };
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      /* private mode: keep in memory */
    }
    applyPrefsToDocument(current);
    listeners.forEach(l => l(current));
  },
  set(patch: Partial<LeniewerPrefs>) {
    current = { ...current, ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch {
      /* private mode: keep in memory */
    }
    applyPrefsToDocument(current);
    listeners.forEach(l => l(current));
  },
  reset() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    current = { ...DEFAULTS };
    applyPrefsToDocument(current);
    listeners.forEach(l => l(current));
  },
  subscribe(l: (p: LeniewerPrefs) => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
