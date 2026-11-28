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

@keyframes lw-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(360%); } }
@keyframes lw-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  ${B} *, ${B} *::before, ${B} *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
  ${B} .lw-scan--sweep > span { animation: none; width: 100%; opacity: .5; }
}
`;
