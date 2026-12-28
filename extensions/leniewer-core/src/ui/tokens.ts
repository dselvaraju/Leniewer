/**
 * Leniewer's design tokens. Two looks, chosen per workstation:
 *  - tide:   charcoal reading panels, a teal worklist, one mint accent (default)
 *  - studio: light panels for bright offices
 *
 * Panes and the ground around panels are black in both. Values and measured
 * contrast are in docs/features/focus-reading-screen.md, "Tokens".
 */

export type ThemeName = 'tide' | 'studio';

export const THEME_NAMES: ThemeName[] = ['tide', 'studio'];

export const THEME_LABELS: Record<ThemeName, { label: string; hint: string }> = {
  tide: { label: 'Tide', hint: 'Dark panels, for reading' },
  studio: { label: 'Studio', hint: 'Light panels, for bright offices' },
};

/** What a workstation or a site chose before the two looks. */
const EARLIER: Record<string, ThemeName> = { reading: 'tide', clinic: 'tide', daylight: 'studio' };

export const themeFrom = (saved: unknown): ThemeName | undefined =>
  THEME_NAMES.includes(saved as ThemeName) ? (saved as ThemeName) : EARLIER[String(saved)];

export type Palette = {
  surface1: string; // panel
  surface2: string; // item on a panel
  surface3: string; // raised, hover
  /** Hairline between things; decoration only. */
  line: string;
  /** The same line without transparency, for the engine's own variables. */
  lineSolid: string;
  /** Edge of fields and outline buttons: 3:1 on every surface. */
  control: string;
  textHigh: string;
  textMid: string;
  accent: string;
  accentInk: string; // text on a filled accent surface
  critical: string;
  warning: string;
  ok: string;
  prior: string;
};

/** Panels of the reading screen. */
export const PALETTES: Record<ThemeName, Palette> = {
  tide: {
    surface1: '#131718',
    surface2: '#1C2122',
    surface3: '#282E2F',
    line: 'rgb(230 240 240 / .10)',
    lineSolid: '#2A3031',
    control: '#7C8889',
    textHigh: '#EEF1F1',
    textMid: '#A9B2B3',
    accent: '#8FF0D2',
    accentInk: '#06302B',
    critical: '#FFA08A',
    warning: '#FFC46B',
    ok: '#8FF0D2',
    prior: '#AFC8FF',
  },
  studio: {
    surface1: '#F3F5F8',
    surface2: '#FFFFFF',
    surface3: '#E5E8EE',
    line: 'rgb(16 20 40 / .12)',
    lineSolid: '#D8DBE1',
    control: '#737A8C',
    textHigh: '#11131A',
    textMid: '#4F5464',
    accent: '#2743F5',
    accentInk: '#FFFFFF',
    critical: '#B3202C',
    warning: '#7A4A00',
    ok: '#0A6B42',
    prior: '#4B3F8F',
  },
};

/** Tide away from images: the worklist and opening local files. */
export const TIDE_WORKLIST: Palette = {
  ...PALETTES.tide,
  surface1: '#0A2329',
  surface2: '#0F3038',
  surface3: '#1B4852',
  line: 'rgb(190 240 232 / .12)',
  lineSolid: '#1F3C40',
  control: '#7FA5A6',
  textHigh: '#F0FAF7',
  textMid: '#A4C6C4',
  critical: '#FFB3A1',
  prior: '#BDD1FF',
};

/** Colours on images and on the black around them. The accent alone follows the look. */
export const ON_IMAGE = {
  text: '#EEF1F1',
  textMid: '#B9C1C2',
  tagGround: '#0B0D0E',
  edge: '#2A3031',
  prior: '#AFC8FF',
  warning: '#FFC46B',
  finding: '#FFD166',
  keyImage: '#FFFFFF',
  railTrack: '#5F6869',
  railLoaded: '#C2CACB',
  accent: { tide: '#8FF0D2', studio: '#8FA3FF' } as Record<ThemeName, string>,
};

/** For anything drawn inside a pane (messages, ECG, documents): the dark palette on black. */
export const PANE_PALETTE: Palette = {
  ...PALETTES.tide,
  textHigh: ON_IMAGE.text,
  textMid: ON_IMAGE.textMid,
};

/** One colour per plane, in the crosshair and in the pane's own name. */
export const PLANE_COLOURS = { axial: '#8FF0D2', coronal: '#AFC8FF', sagittal: '#FFB3DC' };

/** Measurement colours on images, the same in both looks. */
export const ANNOTATION = { measurement: ON_IMAGE.finding, selected: '#FFFFFF' };

/** After the look's own face: the reader's system draws any script it lacks. */
const FALLBACK = "'Segoe UI', 'Yu Gothic UI', 'Microsoft YaHei', 'Malgun Gothic', 'Noto Sans', system-ui, sans-serif";
export const FONT_UI: Record<ThemeName, string> = {
  tide: `'Manrope Variable', ${FALLBACK}`,
  studio: `'Onest Variable', ${FALLBACK}`,
};
/** IDs, corner text and values: 0 and O, 1, l and I differ. */
export const FONT_ID = `'Atkinson Hyperlegible Next', ${FALLBACK}`;

export const MOTION = { panelMs: 140, easing: 'ease-out' };

/** '#RRGGBB' to the 'H S% L%' triplet the engine's HSL variables expect. */
export function hexToHslTriplet(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  const f = (v: number) => Math.round(v * 10) / 10;
  return `${f(h)} ${f(s * 100)}% ${f(l * 100)}%`;
}

/** Leniewer's variables (--lw-*) for one palette. */
export function lwVars(p: Palette): Record<string, string> {
  return {
    '--lw-surface-1': p.surface1,
    '--lw-surface-2': p.surface2,
    '--lw-surface-3': p.surface3,
    '--lw-line': p.line,
    '--lw-control': p.control,
    '--lw-text-high': p.textHigh,
    '--lw-text-mid': p.textMid,
    '--lw-accent': p.accent,
    '--lw-accent-ink': p.accentInk,
    '--lw-accent-soft': `color-mix(in srgb, ${p.accent} 14%, ${p.surface2})`,
    '--lw-critical': p.critical,
    '--lw-warning': p.warning,
    '--lw-ok': p.ok,
    '--lw-prior': p.prior,
  };
}

/** The same in both looks, or following only the look. */
export function lookVars(theme: ThemeName): Record<string, string> {
  return {
    '--lw-font-ui': FONT_UI[theme],
    '--lw-font-id': FONT_ID,
    '--lw-radius': '11px',
    '--lw-radius-lg': '14px',
    '--lw-radius-card': '18px',
    '--lw-motion': `${MOTION.panelMs}ms ${MOTION.easing}`,
    '--lw-chip': '#FFC46B',
    '--lw-chip-ink': '#2A1800',
    '--lw-i-accent': ON_IMAGE.accent[theme],
    '--lw-i-text': ON_IMAGE.text,
    '--lw-i-mid': ON_IMAGE.textMid,
    '--lw-i-tag': ON_IMAGE.tagGround,
    '--lw-i-edge': ON_IMAGE.edge,
    '--lw-i-prior': ON_IMAGE.prior,
    '--lw-i-warning': ON_IMAGE.warning,
    '--lw-i-finding': ON_IMAGE.finding,
    '--lw-i-key': ON_IMAGE.keyImage,
    '--lw-i-track': ON_IMAGE.railTrack,
    '--lw-i-loaded': ON_IMAGE.railLoaded,
  };
}

/** The engine's own variables, pointed at Leniewer's palette, for any part of it still on screen. */
export function engineVars(p: Palette): Record<string, string> {
  const t = hexToHslTriplet;
  return {
    '--highlight': t(p.accent),
    '--neutral': t(p.textMid),
    '--neutral-light': t(p.textHigh),
    '--neutral-dark': t(p.surface3),
    '--background': t(p.surface1),
    '--foreground': t(p.textHigh),
    '--card': t(p.surface2),
    '--card-foreground': t(p.textHigh),
    '--popover': t(p.surface3),
    '--popover-foreground': t(p.textHigh),
    '--primary': t(p.accent),
    '--primary-foreground': t(p.accentInk),
    '--secondary': t(p.surface3),
    '--secondary-foreground': t(p.textHigh),
    '--muted': t(p.surface3),
    '--muted-foreground': t(p.textMid),
    '--accent': t(p.surface3),
    '--accent-foreground': t(p.textHigh),
    '--destructive': t(p.critical),
    '--destructive-foreground': t(p.surface1),
    '--border': t(p.lineSolid),
    '--input': t(p.lineSolid),
    '--ring': t(p.accent),
    '--radius': '0.6875rem',
  };
}
