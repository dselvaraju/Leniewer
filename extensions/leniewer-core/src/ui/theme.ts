/**
 * Installs Leniewer's look: fonts, design tokens for Tide and Studio, and the
 * styles of Leniewer's own components (lw-* classes).
 *
 * Tokens are CSS variables on <body class="leniewer" data-lw-theme="...">, which
 * beat the engine's :root/.dark values and any of its theme preset classes.
 */
import './fonts/fonts.css';
import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/500.css';
import '@fontsource/atkinson-hyperlegible-next/600.css';

import { engineVars, lookVars, lwVars, ON_IMAGE, PALETTES, Palette, PANE_PALETTE, themeFrom, ThemeName, THEME_NAMES, TIDE_WORKLIST } from './tokens';
import { componentCss } from './componentCss';
import { paneCss } from './paneCss';
import { worklistCss } from './worklistCss';
import { applyPrefsToDocument } from '../settings/prefs';

export const LENIEWER_BODY_CLASS = 'leniewer';
const STYLE_ID = 'leniewer-look';
const STORAGE_KEY = 'leniewer.theme';

function block(selector: string, vars: Record<string, string>) {
  return `${selector} {\n${Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')}\n}`;
}

const all = (p: Palette) => ({ ...lwVars(p), ...engineVars(p) });
const B = `body.${LENIEWER_BODY_CLASS}`;

function themeCss() {
  return [
    block(B, { ...all(PALETTES.tide), ...lookVars('tide'), 'color-scheme': 'dark' }),
    block(`${B}[data-lw-theme='tide'][data-lw-screen='worklist']`, all(TIDE_WORKLIST)),
    block(`${B}[data-lw-theme='studio']`, { ...all(PALETTES.studio), ...lookVars('studio'), 'color-scheme': 'light' }),
    // Panes are black in both looks, so what is drawn in them keeps the dark palette.
    ...THEME_NAMES.map(name => {
      const p = { ...PANE_PALETTE, accent: ON_IMAGE.accent[name] };
      return block(`${B}[data-lw-theme='${name}'] [data-cy='viewport-pane'], ${B}[data-lw-theme='${name}'] .lw-on-black`, { ...all(p), 'color-scheme': 'dark' });
    }),
  ].join('\n');
}

const listeners = new Set<(t: ThemeName) => void>();

function readStored(): ThemeName | null {
  try {
    return themeFrom(window.localStorage.getItem(STORAGE_KEY)) ?? null;
  } catch {
    return null;
  }
}

export function getLeniewerTheme(): ThemeName {
  const v = document.body.dataset.lwTheme as ThemeName | undefined;
  return v && THEME_NAMES.includes(v) ? v : 'tide';
}

/** Switch the look for this workstation; remembered across sessions. */
export function setLeniewerTheme(name: ThemeName) {
  const theme = themeFrom(name);
  if (!theme) return;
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
export function installLeniewerTheme(defaultTheme?: string) {
  document.body.classList.add(LENIEWER_BODY_CLASS);
  document.body.dataset.lwTheme = readStored() ?? themeFrom(defaultTheme) ?? 'tide';
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `${themeCss()}\n${componentCss}\n${paneCss}\n${worklistCss}`;
    document.head.appendChild(style);
  }
  document.title = 'Leniewer';
  applyPrefsToDocument();
}

/** Screens away from images wear the worklist's teal in Tide. */
export function wearWorklistLook(): () => void {
  document.body.dataset.lwScreen = 'worklist';
  return () => void delete document.body.dataset.lwScreen;
}
