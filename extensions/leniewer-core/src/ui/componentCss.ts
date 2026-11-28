/**
 * Styles for Leniewer's own components. Plain CSS on Darkroom tokens, so the
 * look never depends on the engine's component library or its Tailwind preset.
 */
const B = 'body.leniewer';

export const componentCss = `
${B} {
  font-family: var(--lw-font-ui);
  font-size: 13px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  background: var(--lw-surface-1);
  color: var(--lw-text-high);
  -webkit-font-smoothing: antialiased;
}
${B} ::placeholder { color: var(--lw-text-mid); opacity: 1; }
${B} ::selection { background: color-mix(in srgb, var(--lw-iris) 35%, transparent); }
${B} :focus-visible { outline: 2px solid var(--lw-iris); outline-offset: 1px; }
${B} * { scrollbar-color: var(--lw-line) transparent; scrollbar-width: thin; }
${B} .lw-mono { font-family: var(--lw-font-mono); font-variant-numeric: tabular-nums; }

/* Buttons */
${B} .lw-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 32px; padding: 0 12px; border-radius: var(--lw-radius);
  font: 500 12px/16px var(--lw-font-ui); color: var(--lw-text-mid);
  background: transparent; border: 1px solid transparent; cursor: pointer;
  transition: background var(--lw-motion), color var(--lw-motion), border-color var(--lw-motion);
  white-space: nowrap;
}
${B} .lw-btn:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-btn:disabled { opacity: .4; cursor: not-allowed; }
${B} .lw-btn--secondary { border-color: var(--lw-line); color: var(--lw-text-high); }
${B} .lw-btn--primary { background: var(--lw-iris); color: var(--lw-iris-ink); font-weight: 600; }
${B} .lw-btn--primary:hover:not(:disabled) { background: color-mix(in srgb, var(--lw-iris) 88%, white); color: var(--lw-iris-ink); }
${B} .lw-btn--lg { height: 40px; padding: 0 16px; font-size: 13px; border-radius: var(--lw-radius-lg); }
${B} .lw-btn--icon { width: 32px; padding: 0; }
${B} .lw-btn[aria-pressed='true'] { background: var(--lw-iris-soft); color: var(--lw-text-high); }

/* Keyboard hint */
${B} .lw-kbd {
  display: inline-flex; align-items: center; height: 18px; padding: 0 5px; margin-left: 6px;
  font: 400 11px/1 var(--lw-font-mono); color: var(--lw-text-mid);
  border: 1px solid var(--lw-line); border-bottom-width: 2px; border-radius: 4px;
}
${B} .lw-btn--primary .lw-kbd { color: inherit; border-color: color-mix(in srgb, currentColor 35%, transparent); }

/* Chips */
${B} .lw-chip {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: var(--lw-radius);
  border: 1px solid var(--lw-line); color: var(--lw-text-mid); font: 500 12px/1 var(--lw-font-ui); white-space: nowrap;
}
${B} .lw-chip--prior { border-color: color-mix(in srgb, var(--lw-prior) 45%, transparent); color: var(--lw-prior); }
${B} .lw-chip--warning { border-color: color-mix(in srgb, var(--lw-warning) 45%, transparent); color: var(--lw-warning); }

/* Tooltip */
${B} .lw-tooltip {
  z-index: 1000; padding: 5px 8px; border-radius: var(--lw-radius);
  background: var(--lw-surface-3); color: var(--lw-text-high); border: 1px solid var(--lw-line);
  font: 400 12px/16px var(--lw-font-ui); box-shadow: 0 6px 20px rgb(0 0 0 / .35);
  animation: lw-fade var(--lw-motion);
}

/* Menus */
${B} .lw-menu {
  z-index: 1000; min-width: 200px; padding: 4px; border-radius: var(--lw-radius-lg);
  background: var(--lw-surface-2); border: 1px solid var(--lw-line); color: var(--lw-text-high);
  box-shadow: 0 12px 32px rgb(0 0 0 / .45); animation: lw-fade var(--lw-motion);
}
${B} .lw-menu-label { padding: 6px 10px 4px; font: 500 11px/14px var(--lw-font-ui); color: var(--lw-text-low); }
${B} .lw-menu-item {
  display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 10px; border-radius: var(--lw-radius);
  font: 400 13px/18px var(--lw-font-ui); color: var(--lw-text-high); cursor: pointer; outline: none; user-select: none;
}
${B} .lw-menu-item[data-highlighted] { background: var(--lw-surface-3); }
${B} .lw-menu-item[data-disabled] { opacity: .4; cursor: not-allowed; }
${B} .lw-menu-item .lw-menu-hint { margin-left: auto; padding-left: 16px; font: 400 11px/1 var(--lw-font-mono); color: var(--lw-text-low); }
${B} .lw-menu-item[aria-checked='true'] .lw-icon { color: var(--lw-iris); }
${B} .lw-menu-sep { height: 1px; margin: 4px 6px; background: var(--lw-line); }

/* Scan line: Darkroom's loading signature, used instead of any spinner */
${B} .lw-scan { position: relative; height: 2px; overflow: hidden; background: color-mix(in srgb, var(--lw-line) 60%, transparent); }
${B} .lw-scan > span { position: absolute; left: 0; top: 0; bottom: 0; background: var(--lw-iris); transition: width 160ms linear; }
${B} .lw-scan--prior > span { background: var(--lw-prior); }
${B} .lw-scan--sweep > span { width: 28%; animation: lw-sweep 1.1s cubic-bezier(.4,0,.2,1) infinite; }
${B} .lw-loading {
  position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  background: var(--lw-surface-1); color: var(--lw-text-mid); font: 400 12px/16px var(--lw-font-ui);
}
${B} .lw-loading--inline { position: relative; inset: auto; min-height: 160px; background: transparent; }
${B} .lw-loading .lw-scan { width: 180px; }
${B} .lw-loading-mark { color: var(--lw-text-high); }

/* Ribbon tools */
${B} .lw-tool {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
  height: 46px; min-width: 46px; padding: 0 4px; border-radius: var(--lw-radius);
  color: var(--lw-text-mid); background: transparent; border: 0; cursor: pointer;
  transition: background var(--lw-motion), color var(--lw-motion);
}
${B} .lw-tool:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-tool:disabled { opacity: .35; cursor: not-allowed; }
${B} .lw-tool[data-active='true'] { background: var(--lw-iris-soft); color: var(--lw-text-high); }
${B} .lw-tool[data-active='true'] .lw-icon { color: var(--lw-iris); }
${B} .lw-tool[data-toggled='true'] .lw-icon { color: var(--lw-iris); }
${B} .lw-tool-label { max-width: 64px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 500 11px/12px var(--lw-font-ui); }
${B} .lw-group-label { padding-top: 1px; text-align: center; font: 400 10.5px/12px var(--lw-font-ui); color: var(--lw-text-low); }

${B} .lw-icon { flex-shrink: 0; }

/* Text on images: mono face, tabular figures, a thin black halo for contrast on any pixel */
${B} .overlay-item {
  font-family: var(--lw-font-mono); font-size: 12px; line-height: 15px; font-variant-numeric: tabular-nums;
  color: #D8D6D0; text-shadow: 0 0 2px #000, 0 0 2px #000, 0 0 1px #000;
}

/* Dialog */
${B} .lw-dialog-overlay { position: fixed; inset: 0; z-index: 900; background: rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); }
${B} .lw-dialog {
  position: fixed; z-index: 901; left: 50%; top: 50%; transform: translate(-50%, -50%);
  max-height: calc(100vh - 48px); display: flex; flex-direction: column; padding: 16px 20px 18px;
  background: var(--lw-surface-2); color: var(--lw-text-high); border: 1px solid var(--lw-line); border-radius: var(--lw-radius-lg);
  box-shadow: 0 24px 64px rgb(0 0 0 / .5); animation: lw-fade var(--lw-motion); outline: none;
}
${B} .lw-dialog-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
${B} .lw-dialog-title { margin: 0; font: 600 15px/20px var(--lw-font-ui); }
${B} .lw-dialog-desc { margin: -6px 0 12px; color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-dialog-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--lw-line); }
${B} .lw-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
${B} .lw-row-gap { display: flex; gap: 8px; }
${B} .lw-flex-1 { flex: 1; }
${B} .lw-truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${B} .lw-link { color: var(--lw-iris); text-underline-offset: 2px; }

/* Switch and select */
${B} .lw-switch {
  position: relative; width: 34px; height: 20px; border-radius: 10px; padding: 0; cursor: pointer;
  background: var(--lw-surface-3); border: 1px solid var(--lw-line); transition: background var(--lw-motion);
}
${B} .lw-switch > span { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--lw-text-mid); transition: transform var(--lw-motion), background var(--lw-motion); }
${B} .lw-switch[aria-checked='true'] { background: var(--lw-iris); border-color: var(--lw-iris); }
${B} .lw-switch[aria-checked='true'] > span { transform: translateX(14px); background: var(--lw-iris-ink); }
${B} .lw-select { position: relative; display: inline-flex; align-items: center; }
${B} .lw-select select {
  appearance: none; height: 32px; min-width: 176px; padding: 0 30px 0 10px; border-radius: var(--lw-radius);
  background: var(--lw-surface-1); color: var(--lw-text-high); border: 1px solid var(--lw-line); font: 400 13px/18px var(--lw-font-ui); cursor: pointer;
}
${B} .lw-select select:hover { border-color: var(--lw-text-low); }
${B} .lw-select .lw-icon { position: absolute; right: 9px; pointer-events: none; color: var(--lw-text-mid); }

/* Settings */
${B} .lw-settings { display: flex; flex-direction: column; height: min(560px, calc(100vh - 140px)); }
${B} .lw-settings-main { display: flex; flex: 1; min-height: 0; }
${B} .lw-settings-nav { display: flex; flex-direction: column; gap: 2px; width: 184px; flex-shrink: 0; padding-right: 12px; border-right: 1px solid var(--lw-line); }
${B} .lw-settings-tab { height: 32px; padding: 0 10px; text-align: left; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); cursor: pointer; }
${B} .lw-settings-tab:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-settings-tab[aria-current='true'] { background: var(--lw-iris-soft); color: var(--lw-text-high); }
${B} .lw-settings-body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 6px 0 22px; }
${B} .lw-set-section { margin-bottom: 18px; }
${B} .lw-set-title { margin: 0 0 2px; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-set-row { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 11px 0; border-bottom: 1px solid var(--lw-line); }
${B} .lw-set-row:last-child { border-bottom: 0; }
${B} .lw-set-label { font-size: 13px; color: var(--lw-text-high); }
${B} .lw-set-hint { margin: 2px 0 0; font-size: 12px; line-height: 17px; color: var(--lw-text-mid); }
${B} .lw-set-lead { margin-bottom: 10px; }
${B} .lw-set-control { flex-shrink: 0; }
${B} .lw-shortcuts { display: grid; grid-template-columns: 1fr 1fr; column-gap: 28px; }
${B} .lw-shortcut-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid var(--lw-line); font-size: 13px; }
${B} .lw-shortcut-key {
  min-width: 84px; height: 26px; padding: 0 8px; border-radius: var(--lw-radius); cursor: pointer;
  font: 400 12px/1 var(--lw-font-mono); color: var(--lw-text-high); background: transparent; border: 1px solid var(--lw-line); border-bottom-width: 2px;
}
${B} .lw-shortcut-key:hover { background: var(--lw-surface-3); }
${B} .lw-shortcut-key[data-recording='true'] { border-color: var(--lw-iris); background: var(--lw-iris-soft); }
${B} .lw-about-id { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
${B} .lw-about-reg { margin-bottom: 18px; padding: 8px 12px; border-radius: var(--lw-radius); font-size: 13px; border: 1px solid color-mix(in srgb, var(--lw-warning) 45%, transparent); background: color-mix(in srgb, var(--lw-warning) 10%, transparent); }

/* Key images */
${B} .lw-keys { display: flex; flex-direction: column; height: 100%; padding: 12px; }
${B} .lw-keys-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
${B} .lw-keys-title { font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-keys-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
${B} .lw-keys-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; }
${B} .lw-key-badge { display: inline-flex; align-items: center; gap: 4px; padding: 1px 6px; border-radius: 4px; font: 500 11px/16px var(--lw-font-ui); }

/* Findings rows (inspector, key images) */
${B} .lw-finding { display: flex; align-items: center; gap: 2px; border-radius: var(--lw-radius); }
${B} .lw-finding:hover, ${B} .lw-finding[data-selected='true'] { background: var(--lw-surface-3); }
${B} .lw-finding[data-selected='true'] { box-shadow: inset 2px 0 0 var(--lw-iris); }
${B} .lw-finding[data-hidden='true'] .lw-finding-main { opacity: .5; }
${B} .lw-finding-main { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; padding: 6px 8px; border: 0; background: transparent; color: var(--lw-text-high); text-align: left; cursor: pointer; border-radius: var(--lw-radius); }
${B} .lw-finding-n { width: 18px; flex-shrink: 0; color: var(--lw-text-low); font-size: 12px; }
${B} .lw-finding-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
${B} .lw-finding-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
${B} .lw-finding-where { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; color: var(--lw-text-mid); }
${B} .lw-finding-value { flex-shrink: 0; font-size: 12px; color: var(--lw-text-high); }
${B} .lw-finding-act { width: 28px; height: 28px; opacity: 0; }
${B} .lw-finding:hover .lw-finding-act, ${B} .lw-finding-act:focus-visible, ${B} .lw-finding[data-hidden='true'] .lw-finding-act { opacity: 1; }

/* Preferences (settings/prefs.ts) */
body.leniewer-no-corner-text [data-cy^='viewport-overlay-'] { visibility: hidden; }
body.leniewer-no-corner-text [data-cy='viewport-pane'] { position: relative; }
body.leniewer-no-corner-text [data-cy='viewport-pane']::after {
  content: 'Corner text off'; position: absolute; left: 8px; bottom: 6px; z-index: 5;
  font: 400 11px/1 var(--lw-font-ui); color: #8F8D88; pointer-events: none;
}
body.leniewer-compact-ribbon .lw-tool-label { display: none; }
body.leniewer-compact-ribbon .lw-tool { height: 40px; min-width: 40px; }

@keyframes lw-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(360%); } }
@keyframes lw-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  ${B} *, ${B} *::before, ${B} *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
  ${B} .lw-scan--sweep > span { animation: none; width: 100%; opacity: .5; }
}
`;
