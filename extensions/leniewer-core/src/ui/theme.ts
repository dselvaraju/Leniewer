/**
 * Installs the Darkroom theme: fonts, design tokens for the three room themes,
 * and the styles of Leniewer's own components (lw-* classes).
 *
 * Tokens are CSS variables on <body class="leniewer" data-lw-theme="...">, which
 * beat the engine's :root/.dark values and any of its theme preset classes.
 */
import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/500.css';
import '@fontsource/atkinson-hyperlegible-next/600.css';
import '@fontsource/atkinson-hyperlegible-mono/400.css';
import '@fontsource/atkinson-hyperlegible-mono/500.css';

import { PALETTES, THEME_NAMES, ThemeName, darkroomVars, engineVars } from './tokens';
import { componentCss } from './componentCss';
import { applyPrefsToDocument } from '../settings/prefs';

export const LENIEWER_BODY_CLASS = 'leniewer';
const STYLE_ID = 'leniewer-darkroom';
const STORAGE_KEY = 'leniewer.theme';

function block(selector: string, vars: Record<string, string>) {
  return `${selector} {\n${Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')}\n}`;
}

function themeCss() {
  return THEME_NAMES.map(name => {
    const p = PALETTES[name];
    const vars = { ...darkroomVars(p), ...engineVars(p) };
    const sel =
      name === 'reading'
        ? `body.${LENIEWER_BODY_CLASS}, body.${LENIEWER_BODY_CLASS}[data-lw-theme='reading']`
        : `body.${LENIEWER_BODY_CLASS}[data-lw-theme='${name}']`;
    return block(sel, { ...vars, 'color-scheme': name === 'daylight' ? 'light' : 'dark' });
  }).join('\n');
}

/**
 * Images are always on black, so text drawn over them (corner overlays,
 * orientation markers, thumbnail labels) keeps the reading-room colours in
 * every theme, including Daylight.
 */
function onImageCss() {
  const p = PALETTES.reading;
  const scopes = ["[data-cy='viewport-pane']", '.series-modality-label'];
  const sel = scopes.map(s => `body.${LENIEWER_BODY_CLASS}[data-lw-theme='daylight'] ${s}`).join(',\n');
  return block(sel, { ...darkroomVars(p), ...engineVars(p), 'color-scheme': 'dark' });
}

const listeners = new Set<(t: ThemeName) => void>();

function readStored(): ThemeName | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY) as ThemeName | null;
    return v && THEME_NAMES.includes(v) ? v : null;
  } catch {
    return null;
  }
}

export function getLeniewerTheme(): ThemeName {
  const v = document.body.dataset.lwTheme as ThemeName | undefined;
  return v && THEME_NAMES.includes(v) ? v : 'reading';
}

/** Switch the room theme for this workstation; remembered across sessions. */
export function setLeniewerTheme(theme: ThemeName) {
  if (!THEME_NAMES.includes(theme)) return;
  document.body.dataset.lwTheme = theme;
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private windows and locked-down sites: the theme just isn't remembered.
  }
  listeners.forEach(fn => fn(theme));
}

export function subscribeLeniewerTheme(fn: (t: ThemeName) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * @param defaultTheme the site default from app config (leniewer.theme); a
 *   choice the user made on this workstation wins over it.
 */
export function installLeniewerTheme(defaultTheme?: ThemeName) {
  document.body.classList.add(LENIEWER_BODY_CLASS);
  document.body.dataset.lwTheme = readStored() ?? (defaultTheme && THEME_NAMES.includes(defaultTheme) ? defaultTheme : 'reading');
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `${themeCss()}\n${onImageCss()}\n${componentCss}`;
    document.head.appendChild(style);
  }
  document.title = 'Leniewer';
  applyPrefsToDocument();
}
