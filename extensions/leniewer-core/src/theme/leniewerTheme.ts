import { applyPrefsToDocument } from '../settings/prefs';
/**
 * Leniewer reading-room theme.
 *
 * Neutral graphite surfaces (no blue cast, so they don't tint how grey-scale
 * images look), one cool accent for interactive state, and amber reserved for
 * warnings. Applied as CSS variables on <body class="leniewer">, which beats
 * OHIF's :root/.dark values and any OHIF theme preset class.
 */
export const LENIEWER_BODY_CLASS = 'leniewer';
const STYLE_ID = 'leniewer-theme';

const vars: Record<string, string> = {
  highlight: '190 80% 55%',
  neutral: '220 6% 60%',
  'neutral-light': '220 10% 82%',
  'neutral-dark': '220 6% 20%',
  background: '220 6% 4%',
  foreground: '220 10% 92%',
  card: '220 6% 9%',
  'card-foreground': '220 10% 92%',
  popover: '220 6% 12%',
  'popover-foreground': '220 10% 92%',
  primary: '190 80% 55%',
  'primary-foreground': '220 6% 6%',
  secondary: '220 6% 18%',
  'secondary-foreground': '220 10% 88%',
  muted: '220 6% 11%',
  'muted-foreground': '220 6% 62%',
  accent: '220 6% 16%',
  'accent-foreground': '220 10% 95%',
  destructive: '0 65% 45%',
  'destructive-foreground': '0 0% 98%',
  border: '220 6% 17%',
  input: '220 6% 20%',
  ring: '190 80% 55%',
  radius: '0.25rem',
};

const css = `
body.${LENIEWER_BODY_CLASS} {
${Object.entries(vars)
  .map(([k, v]) => `  --${k}: ${v};`)
  .join('\n')}
  font-family: 'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif;
  font-feature-settings: 'tnum' 1;
}
body.${LENIEWER_BODY_CLASS} ::selection { background: hsl(190 80% 55% / 0.35); }
/* Preferences (settings/prefs.ts) */
body.leniewer-no-corner-text [data-cy^='viewport-overlay-'] { visibility: hidden; }
body.leniewer-no-corner-text [data-cy='viewport-pane'] { position: relative; }
body.leniewer-no-corner-text [data-cy='viewport-pane']::after {
  content: 'Corner text off'; position: absolute; left: 8px; bottom: 6px; z-index: 5;
  font-size: 10px; letter-spacing: 0.06em; color: hsl(var(--muted-foreground)); pointer-events: none;
}
body.leniewer-compact-ribbon [data-cy='leniewer-tool-palette'] button > span { display: none; }
`;

export function installLeniewerTheme() {
  document.body.classList.add(LENIEWER_BODY_CLASS);
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }
  document.title = 'Leniewer';
  applyPrefsToDocument();
}
