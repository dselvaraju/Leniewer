/**
 * Darkroom design tokens: Leniewer's own design language.
 *
 * The image is the brightest thing on screen. Surfaces are graphite with zero
 * hue (they never tint grey-scale images), text is a warm off-white, and there
 * is one accent, Iris. Status colours carry clinical meaning only. See the
 * "Leniewer UI strategy" doc for the rationale.
 *
 * Three themes match the room the reader sits in:
 *  - reading:  dim reading room (default)
 *  - clinic:   brighter rooms, e.g. above 75 lux
 *  - daylight: worklist desks, referrers and mobile
 *
 * Viewports are always black, in every theme.
 */

export type ThemeName = 'reading' | 'clinic' | 'daylight';

export const THEME_NAMES: ThemeName[] = ['reading', 'clinic', 'daylight'];

export const THEME_LABELS: Record<ThemeName, { label: string; hint: string }> = {
  reading: { label: 'Reading room', hint: 'Dim room, darkest interface' },
  clinic: { label: 'Clinic', hint: 'Brighter rooms' },
  daylight: { label: 'Daylight', hint: 'Office desks, worklist, referrers' },
};

type Palette = {
  viewport: string;
  surface1: string;
  surface2: string;
  surface3: string;
  line: string;
  textHigh: string;
  textMid: string;
  textLow: string;
  iris: string;
  irisInk: string; // text on a filled Iris surface
  critical: string;
  warning: string;
  ok: string;
  prior: string;
};

export const PALETTES: Record<ThemeName, Palette> = {
  reading: {
    viewport: '#000000',
    surface1: '#0B0B0C',
    surface2: '#131314',
    surface3: '#1C1C1E',
    line: '#262628',
    textHigh: '#E4E2DC',
    textMid: '#9E9C96',
    textLow: '#67655F',
    iris: '#A08CFF',
    irisInk: '#14112A',
    critical: '#E5484D',
    warning: '#E8A23A',
    ok: '#4CB782',
    prior: '#C8B48A',
  },
  clinic: {
    viewport: '#000000',
    surface1: '#151517',
    surface2: '#1D1D20',
    surface3: '#26262A',
    line: '#333337',
    textHigh: '#ECEAE4',
    textMid: '#A9A7A1',
    textLow: '#75736D',
    iris: '#A99AFF',
    irisInk: '#14112A',
    critical: '#E5484D',
    warning: '#E8A23A',
    ok: '#4CB782',
    prior: '#C8B48A',
  },
  daylight: {
    viewport: '#000000',
    surface1: '#F6F5F2',
    surface2: '#FFFFFF',
    surface3: '#EDECE8',
    line: '#DAD8D2',
    textHigh: '#1A1A1C',
    textMid: '#5C5A55',
    textLow: '#8C8A84',
    iris: '#5B45D6',
    irisInk: '#FFFFFF',
    critical: '#C9252C',
    warning: '#A86A00',
    ok: '#18794E',
    prior: '#7A6634',
  },
};

/** Annotation colours, tuned for visibility on grey-scale; the same in every theme. */
export const ANNOTATION = {
  measurement: '#F2D16B',
  selected: '#A08CFF',
  ai: '#E8A23A',
};

export const FONT_UI = "'Atkinson Hyperlegible Next', 'Segoe UI', system-ui, sans-serif";
export const FONT_MONO = "'Atkinson Hyperlegible Mono', ui-monospace, 'SF Mono', Menlo, monospace";

/** Type scale (px): size / line height / weight. */
export const TYPE = {
  display: [22, 28, 600],
  patient: [17, 22, 600],
  heading: [14, 20, 600],
  body: [13, 18, 400],
  label: [12, 16, 500],
  caption: [11, 14, 400],
  overlay: [12, 15, 400],
} as const;

export const MOTION = { panelMs: 120, easing: 'cubic-bezier(0.2, 0, 0, 1)' };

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

/** Darkroom variables (--lw-*) for one theme. */
export function darkroomVars(p: Palette): Record<string, string> {
  return {
    '--lw-viewport': p.viewport,
    '--lw-surface-1': p.surface1,
    '--lw-surface-2': p.surface2,
    '--lw-surface-3': p.surface3,
    '--lw-line': p.line,
    '--lw-text-high': p.textHigh,
    '--lw-text-mid': p.textMid,
    '--lw-text-low': p.textLow,
    '--lw-iris': p.iris,
    '--lw-iris-ink': p.irisInk,
    '--lw-iris-soft': `color-mix(in srgb, ${p.iris} 14%, transparent)`,
    '--lw-critical': p.critical,
    '--lw-warning': p.warning,
    '--lw-ok': p.ok,
    '--lw-prior': p.prior,
    '--lw-font-ui': FONT_UI,
    '--lw-font-mono': FONT_MONO,
    '--lw-radius': '6px',
    '--lw-radius-lg': '8px',
    '--lw-motion': `${MOTION.panelMs}ms ${MOTION.easing}`,
  };
}

/**
 * The engine's own variables, pointed at Darkroom, so any engine component that
 * is still on screen picks up Darkroom surfaces and Iris instead of its own
 * blues and cyan. These go away screen by screen as Leniewer components replace
 * the engine's.
 */
export function engineVars(p: Palette): Record<string, string> {
  const t = hexToHslTriplet;
  return {
    '--highlight': t(p.iris),
    '--neutral': t(p.textMid),
    '--neutral-light': t(p.textHigh),
    '--neutral-dark': t(p.surface3),
    '--background': t(p.surface1),
    '--foreground': t(p.textHigh),
    '--card': t(p.surface2),
    '--card-foreground': t(p.textHigh),
    '--popover': t(p.surface3),
    '--popover-foreground': t(p.textHigh),
    '--primary': t(p.iris),
    '--primary-foreground': t(p.irisInk),
    '--secondary': t(p.surface3),
    '--secondary-foreground': t(p.textHigh),
    '--muted': t(p.surface3),
    '--muted-foreground': t(p.textMid),
    '--accent': t(p.surface3),
    '--accent-foreground': t(p.textHigh),
    '--destructive': t(p.critical),
    '--destructive-foreground': '0 0% 100%',
    '--border': t(p.line),
    '--input': t(p.line),
    '--ring': t(p.iris),
    '--radius': '0.375rem',
  };
}
