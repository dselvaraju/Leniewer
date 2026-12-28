/**
 * Styles for Leniewer's own components. Plain CSS on Leniewer's tokens, so the
 * look never depends on the engine's component library or its Tailwind preset.
 */
const B = 'body.leniewer';

export const componentCss = `
${B} {
  font-family: var(--lw-font-ui);
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  font-variant-numeric: tabular-nums;
  word-spacing: .06em;
  background: var(--lw-surface-1);
  color: var(--lw-text-high);
  -webkit-font-smoothing: antialiased;
}
${B} ::placeholder { color: var(--lw-text-mid); opacity: 1; }
${B} ::selection { background: color-mix(in srgb, var(--lw-accent) 35%, transparent); }
${B} :focus-visible { outline: 2px solid var(--lw-accent); outline-offset: 2px; }
${B} * { scrollbar-color: var(--lw-control) transparent; scrollbar-width: thin; }
${B} .lw-mono { font-family: var(--lw-font-id); font-variant-numeric: tabular-nums; }

/* Buttons */
${B} .lw-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 32px; padding: 0 12px; border-radius: var(--lw-radius);
  font: 600 13px/18px var(--lw-font-ui); color: var(--lw-text-mid);
  background: transparent; border: 1px solid transparent; cursor: pointer;
  transition: background var(--lw-motion), color var(--lw-motion), border-color var(--lw-motion);
  white-space: nowrap;
}
${B} .lw-btn:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-btn:disabled { opacity: .4; cursor: not-allowed; }
${B} .lw-btn--secondary { border-color: var(--lw-control); color: var(--lw-text-high); }
${B} .lw-btn--primary { background: var(--lw-accent); color: var(--lw-accent-ink); font-weight: 600; }
${B} .lw-btn--primary:hover:not(:disabled) { background: color-mix(in srgb, var(--lw-accent) 88%, white); color: var(--lw-accent-ink); }
${B} .lw-btn--lg { height: 42px; padding: 0 16px; font-size: 14px; border-radius: var(--lw-radius-lg); }
${B} .lw-btn--icon { width: 32px; padding: 0; }
${B} .lw-btn[aria-pressed='true'] { background: var(--lw-accent); color: var(--lw-accent-ink); }

/* Keyboard hint */
${B} .lw-kbd {
  display: inline-flex; align-items: center; height: 18px; padding: 0 5px; margin-left: 6px;
  font: 600 12px/1 var(--lw-font-ui); color: var(--lw-text-mid);
  border: 1px solid var(--lw-line); border-radius: 6px;
}
${B} .lw-btn--primary .lw-kbd { color: inherit; border-color: color-mix(in srgb, currentColor 35%, transparent); }

/* Chips */
${B} .lw-chip {
  display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 7px;
  border: 1px solid var(--lw-control); color: var(--lw-text-mid); font: 600 12px/1 var(--lw-font-ui); white-space: nowrap;
}
${B} .lw-chip--prior { border-color: var(--lw-prior); color: var(--lw-prior); }
${B} .lw-chip--warning { border-color: transparent; background: var(--lw-chip); color: var(--lw-chip-ink); }

/* Tooltip */
${B} .lw-tooltip {
  z-index: 1000; padding: 6px 10px; border-radius: 9px; max-width: 360px;
  background: var(--lw-surface-3); color: var(--lw-text-high); border: 1px solid var(--lw-line);
  font: 500 12px/16px var(--lw-font-ui); box-shadow: 0 6px 20px rgb(0 0 0 / .45);
  animation: lw-fade var(--lw-motion);
}

/* Menus */
${B} .lw-menu {
  z-index: 1000; min-width: 212px; padding: 6px; border-radius: var(--lw-radius-lg);
  background: var(--lw-surface-2); border: 1px solid var(--lw-line); color: var(--lw-text-high);
  box-shadow: 0 14px 36px rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion);
}
${B} .lw-menu-label { padding: 6px 10px 4px; font: 500 12px/14px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-menu-item {
  display: flex; align-items: center; gap: 10px; min-height: 36px; padding: 0 10px; border-radius: 9px;
  font: 600 14px/20px var(--lw-font-ui); color: var(--lw-text-high); cursor: pointer; outline: none; user-select: none;
}
${B} .lw-menu-item[data-highlighted] { background: var(--lw-surface-3); }
${B} .lw-menu-item[data-disabled] { opacity: .4; cursor: not-allowed; }
${B} .lw-menu-item .lw-menu-hint { margin-left: auto; padding-left: 16px; font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-mid); }
${B} .lw-menu-item[aria-checked='true'] .lw-icon { color: var(--lw-accent); }
${B} .lw-menu-sep { height: 1px; margin: 4px 6px; background: var(--lw-line); }

/* Scan line: Leniewer's loading signature, used instead of any spinner */
${B} .lw-scan { position: relative; height: 2px; overflow: hidden; background: color-mix(in srgb, var(--lw-line) 60%, transparent); }
${B} .lw-scan > span { position: absolute; left: 0; top: 0; bottom: 0; background: var(--lw-accent); transition: width 160ms linear; }
${B} .lw-scan--prior > span { background: var(--lw-prior); }
${B} .lw-scan--sweep > span { width: 28%; animation: lw-sweep 1.1s cubic-bezier(.4,0,.2,1) infinite; }
${B} .lw-loading {
  position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  background: var(--lw-surface-1); color: var(--lw-text-mid); font: 500 12px/16px var(--lw-font-ui);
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
${B} .lw-tool[data-active='true'] { background: var(--lw-accent-soft); color: var(--lw-text-high); }
${B} .lw-tool[data-active='true'] .lw-icon { color: var(--lw-accent); }
${B} .lw-tool[data-toggled='true'] .lw-icon { color: var(--lw-accent); }
${B} .lw-tool-label { max-width: 64px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 500 12px/12px var(--lw-font-ui); }
${B} .lw-group-label { padding-top: 1px; text-align: center; font: 500 12px/12px var(--lw-font-ui); color: var(--lw-text-mid); }

${B} .lw-icon { flex-shrink: 0; }

/* Text on images: a solid black outline, so white anatomy cannot hide it */
${B} .overlay-item {
  font-family: var(--lw-font-id); font-size: 12.5px; font-weight: 500; line-height: 16px; font-variant-numeric: tabular-nums;
  color: var(--lw-i-text); text-shadow: 1px 0 #000, -1px 0 #000, 0 1px #000, 0 -1px #000, 0 0 4px #000;
}

/* Measurements: a black edge all round, so they stay readable on white anatomy */
${B} .svg-layer:has(> :not(defs)) { filter: drop-shadow(1.25px 0 #000) drop-shadow(-1.25px 0 #000) drop-shadow(0 1.25px #000) drop-shadow(0 -1.25px #000); }

/* Dialog */
${B} .lw-dialog-overlay { position: fixed; inset: 0; z-index: 900; background: rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); }
${B} .lw-dialog {
  position: fixed; z-index: 901; left: 50%; top: 50%; transform: translate(-50%, -50%);
  max-height: calc(100vh - 48px); display: flex; flex-direction: column; padding: 16px 20px 18px;
  background: var(--lw-surface-2); color: var(--lw-text-high); border: 1px solid var(--lw-line); border-radius: var(--lw-radius-card);
  box-shadow: 0 14px 36px rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); outline: none;
}
${B} .lw-dialog-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
${B} .lw-dialog-title { margin: 0; font: 650 16px/20px var(--lw-font-ui); }
${B} .lw-dialog-desc { margin: -6px 0 12px; color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-dialog-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--lw-line); }
${B} .lw-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
${B} .lw-row-gap { display: flex; gap: 8px; }
${B} .lw-flex-1 { flex: 1; }
${B} .lw-truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${B} .lw-link { color: var(--lw-accent); text-underline-offset: 2px; }

/* Text fields */
${B} .lw-input, ${B} .lw-textarea {
  width: 100%; padding: 6px 10px; border-radius: var(--lw-radius); outline: none;
  background: var(--lw-surface-1); color: var(--lw-text-high); border: 1px solid var(--lw-control);
  font: 500 14px/20px var(--lw-font-ui); transition: border-color var(--lw-motion);
}
${B} .lw-input { height: 36px; }
${B} .lw-textarea { min-height: 96px; resize: vertical; line-height: 19px; }
${B} .lw-input:hover, ${B} .lw-textarea:hover { border-color: var(--lw-text-mid); }
${B} .lw-input:focus-visible, ${B} .lw-textarea:focus-visible { border-color: var(--lw-accent); outline: none; box-shadow: 0 0 0 1px var(--lw-accent); }
${B} .lw-input:disabled, ${B} .lw-textarea:disabled { opacity: .5; }

/* Switch and select */
${B} .lw-switch {
  position: relative; width: 34px; height: 20px; border-radius: 10px; padding: 0; cursor: pointer;
  background: var(--lw-surface-3); border: 1px solid var(--lw-control); transition: background var(--lw-motion);
}
${B} .lw-switch > span { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--lw-text-mid); transition: transform var(--lw-motion), background var(--lw-motion); }
${B} .lw-switch[aria-checked='true'] { background: var(--lw-accent); border-color: var(--lw-accent); }
${B} .lw-switch[aria-checked='true'] > span { transform: translateX(14px); background: var(--lw-accent-ink); }
${B} .lw-select { position: relative; display: inline-flex; align-items: center; }
${B} .lw-select select {
  appearance: none; height: 34px; min-width: 176px; padding: 0 30px 0 10px; border-radius: var(--lw-radius);
  background: var(--lw-surface-1); color: var(--lw-text-high); border: 1px solid var(--lw-control); font: 500 13px/18px var(--lw-font-ui); cursor: pointer;
}
${B} .lw-select select:hover { border-color: var(--lw-text-mid); }
${B} .lw-select .lw-icon { position: absolute; right: 9px; pointer-events: none; color: var(--lw-text-mid); }

/* Settings */
${B} .lw-settings { display: flex; flex-direction: column; height: min(560px, calc(100vh - 140px)); }
${B} .lw-settings-main { display: flex; flex: 1; min-height: 0; }
${B} .lw-settings-nav { display: flex; flex-direction: column; gap: 2px; width: 184px; flex-shrink: 0; padding-right: 12px; border-right: 1px solid var(--lw-line); }
${B} .lw-settings-tab { height: 32px; padding: 0 10px; text-align: left; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); cursor: pointer; }
${B} .lw-settings-tab:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-settings-tab[aria-current='true'] { background: var(--lw-accent-soft); color: var(--lw-text-high); }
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
  font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-high); background: transparent; border: 1px solid var(--lw-control);
}
${B} .lw-shortcut-key:hover { background: var(--lw-surface-3); }
${B} .lw-shortcut-key[data-recording='true'] { border-color: var(--lw-accent); background: var(--lw-accent-soft); }
${B} .lw-about-id { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
${B} .lw-about-reg { margin-bottom: 18px; padding: 8px 12px; border-radius: var(--lw-radius); font-size: 13px; border: 1px solid color-mix(in srgb, var(--lw-warning) 45%, transparent); background: color-mix(in srgb, var(--lw-warning) 10%, transparent); }

/* Key images */
${B} .lw-keys { display: flex; flex-direction: column; height: 100%; padding: 12px; }
${B} .lw-keys-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
${B} .lw-keys-title { font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-keys-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
${B} .lw-keys-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; }
${B} .lw-key-mark { display: inline-flex; color: var(--lw-warning); }
${B} .lw-key-badge { display: inline-flex; align-items: center; gap: 5px; margin-top: 4px; padding: 2px 8px; border-radius: 7px; color: var(--lw-i-key); background: var(--lw-i-tag); box-shadow: inset 0 0 0 1px currentColor; text-shadow: none; font: 500 12px/16px var(--lw-font-ui); }

/* Findings rows (inspector, key images) */
${B} .lw-finding { display: flex; align-items: center; gap: 2px; border-radius: var(--lw-radius); }
${B} .lw-finding:hover, ${B} .lw-finding[data-selected='true'] { background: var(--lw-surface-3); }
${B} .lw-finding[data-selected='true'] { box-shadow: inset 2px 0 0 var(--lw-accent); }
${B} .lw-finding[data-hidden='true'] .lw-finding-main { opacity: .5; }
${B} .lw-finding-main { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; padding: 6px 8px; border: 0; background: transparent; color: var(--lw-text-high); text-align: left; cursor: pointer; border-radius: var(--lw-radius); }
${B} .lw-finding-n { width: 18px; flex-shrink: 0; color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-finding-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
${B} .lw-finding-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
${B} .lw-finding-where { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-finding-value { flex-shrink: 0; font-size: 12px; color: var(--lw-text-high); }
${B} .lw-finding-act { width: 28px; height: 28px; opacity: 0; }
${B} .lw-finding:hover .lw-finding-act, ${B} .lw-finding-act:focus-visible, ${B} .lw-finding[data-hidden='true'] .lw-finding-act { opacity: 1; }

/* Reading shell: series tray, inspector, side columns */
${B} .lw-side { position: relative; display: flex; flex-direction: column; flex-shrink: 0; min-height: 0; background: var(--lw-surface-1); }
${B} .lw-side--left { border-right: 1px solid var(--lw-line); }
${B} .lw-side--right { border-left: 1px solid var(--lw-line); }
${B} .lw-side-grip { position: absolute; top: 0; bottom: 0; width: 6px; z-index: 5; cursor: col-resize; }
${B} .lw-side--left .lw-side-grip { right: -3px; }
${B} .lw-side--right .lw-side-grip { left: -3px; }
${B} .lw-side-grip:hover, ${B} .lw-side-grip[data-dragging='true'] { background: color-mix(in srgb, var(--lw-accent) 50%, transparent); }
${B} .lw-rail { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 40px; padding-top: 6px; flex-shrink: 0; background: var(--lw-surface-1); border-left: 1px solid var(--lw-line); }

${B} .lw-tray { display: flex; flex-direction: column; height: 100%; min-height: 0; }
${B} .lw-tray-head, ${B} .lw-insp-head { display: flex; align-items: center; gap: 4px; height: 40px; padding: 0 6px 0 12px; flex-shrink: 0; border-bottom: 1px solid var(--lw-line); }
${B} .lw-tray[data-compact='true'] .lw-tray-head { padding: 0; justify-content: center; }
${B} .lw-tray-title { flex: 1; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-tray-body { flex: 1; min-height: 0; overflow-y: auto; padding: 8px; }
${B} .lw-tray[data-compact='true'] .lw-tray-body { padding: 6px 4px; }
${B} .lw-tray-loading { padding: 24px 12px; }
${B} .lw-tray-study { margin-bottom: 14px; }
${B} .lw-tray-study-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 2px 6px; }
${B} .lw-tray-study-tag { font: 600 12px/16px var(--lw-font-ui); color: var(--lw-accent); }
${B} .lw-tray-study[data-relation] .lw-tray-study-tag { color: var(--lw-text-high); }
${B} .lw-tray-study[data-relation='current'] .lw-tray-study-tag { color: var(--lw-accent); }
${B} .lw-tray-study[data-prior='true'] .lw-tray-study-tag { color: var(--lw-prior); }
${B} .lw-tray-study:is([data-relation='different'], [data-relation='unconfirmed']) .lw-tray-study-tag { color: var(--lw-warning); }
${B} .lw-tray-study-tag.lw-tray-older { color: var(--lw-text-mid); }
${B} .lw-tray-date { font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-tray-study-desc { margin: -2px 2px 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; color: var(--lw-text-high); }
${B} .lw-tray-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 6px; }
${B} .lw-tray[data-compact='true'] .lw-tray-grid { grid-template-columns: 1fr; }
${B} .lw-thumb {
  position: relative; display: flex; flex-direction: column; gap: 4px; padding: 4px; min-width: 0; text-align: left; cursor: pointer;
  background: var(--lw-surface-2); border: 1px solid transparent; border-radius: var(--lw-radius); color: var(--lw-text-high);
  transition: border-color var(--lw-motion), background var(--lw-motion);
}
${B} .lw-thumb:hover { background: var(--lw-surface-3); }
${B} .lw-thumb[data-shown='true'] { border-color: var(--lw-line); }
${B} .lw-thumb[data-active='true'] { border-color: var(--lw-accent); }
${B} .lw-thumb[data-prior='true'][data-active='true'] { border-color: var(--lw-prior); }
${B} .lw-thumb-img { display: flex; align-items: center; justify-content: center; aspect-ratio: 1; overflow: hidden; border-radius: 3px; background: #000; }
${B} .lw-thumb-img img { width: 100%; height: 100%; object-fit: contain; }
${B} .lw-thumb-notice { position: absolute; top: 8px; right: 8px; color: var(--lw-i-warning); }
${B} .lw-thumb-empty { padding: 0 6px; text-align: center; font: 500 12px/1.3 var(--lw-font-id); color: var(--lw-i-mid); }
${B} .lw-thumb-label { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; padding: 0 2px; font-size: 12px; line-height: 16px; }
${B} .lw-thumb-label .lw-mono { flex-shrink: 0; font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-thumb-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${B} .lw-thumb-load { position: absolute; left: 4px; right: 4px; bottom: 0; }
${B} .lw-tray-row { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; width: 100%; padding: 6px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-high); font-size: 12px; cursor: pointer; text-align: left; }
${B} .lw-tray-row:hover { background: var(--lw-surface-3); }
${B} .lw-tray-row .lw-mono { color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-tray-mismatch { display: flex; flex-direction: column; gap: 2px; padding: 6px; border-radius: var(--lw-radius); border: 1px solid color-mix(in srgb, var(--lw-warning) 40%, transparent); font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-match-note { padding: 0 2px 6px; overflow-wrap: anywhere; font-size: 12px; line-height: 15px; color: var(--lw-text-mid); }
${B} .lw-rel { font-size: 12px; white-space: nowrap; color: var(--lw-text-mid); }
${B} .lw-rel[data-relation='prior'] { color: var(--lw-prior); }
${B} :is(.lw-match-note, .lw-rel):is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-warning); }
${B} .lw-tray-row .lw-tray-row-desc { flex: 1 1 0; }
${B} .lw-tray-row .lw-rel { flex-basis: 100%; }
${B} .lw-tray-row-desc { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

${B} .lw-insp { display: flex; flex-direction: column; height: 100%; min-height: 0; }
${B} .lw-insp-head { padding-left: 6px; }
${B} .lw-tab { height: 28px; padding: 0 10px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 12px/16px var(--lw-font-ui); cursor: pointer; }
${B} .lw-tab:hover { color: var(--lw-text-high); background: var(--lw-surface-3); }
${B} .lw-tab[aria-selected='true'] { color: var(--lw-text-high); background: var(--lw-accent-soft); }
${B} .lw-insp-body { flex: 1; min-height: 0; overflow-y: auto; }
${B} .lw-insp-list { padding: 8px 6px; }
${B} .lw-insp-group { margin-bottom: 12px; }
${B} .lw-insp-group-head { display: flex; align-items: center; gap: 8px; padding: 2px 8px 6px; }
${B} .lw-insp-group-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-insp-count { font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-insp-empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 40px 20px; text-align: center; color: var(--lw-text-mid); }
${B} .lw-insp-empty p { margin: 0; }
${B} .lw-insp-hint { font-size: 12px; color: var(--lw-text-mid); }

/* Layout picker */
${B} .lw-grid-pick { display: grid; grid-template-columns: repeat(4, 22px); gap: 3px; padding: 6px; }
${B} .lw-grid-cell { width: 22px; height: 22px; padding: 0; border-radius: 3px; border: 1px solid var(--lw-line); background: var(--lw-surface-1); cursor: pointer; }
${B} .lw-grid-cell[data-on='true'] { background: var(--lw-accent-soft); border-color: var(--lw-accent); }
${B} .lw-grid-size { padding: 2px 8px 6px; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }

/* Command palette */
${B} .lw-cmdk { padding: 0; overflow: hidden; }
${B} .lw-cmdk .lw-dialog-head { display: none; }
${B} .lw-cmdk-input { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 14px; border-bottom: 1px solid var(--lw-line); color: var(--lw-text-mid); }
${B} .lw-cmdk-input input { flex: 1; height: 100%; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 500 15px/20px var(--lw-font-ui); }
${B} .lw-cmdk-list { max-height: min(420px, calc(100vh - 200px)); overflow-y: auto; padding: 6px; }
${B} .lw-cmdk-group { padding: 8px 10px 4px; font: 600 12px/14px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-cmdk-item { display: flex; align-items: center; gap: 10px; width: 100%; height: 34px; padding: 0 10px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${B} .lw-cmdk-item[data-selected='true'] { background: var(--lw-surface-3); box-shadow: inset 2px 0 0 var(--lw-accent); }
${B} .lw-cmdk-item .lw-menu-hint { margin-left: auto; font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-mid); }
${B} .lw-cmdk-item[aria-disabled='true'] { color: var(--lw-text-mid); cursor: not-allowed; }
${B} .lw-cmdk-item > span:not(.lw-menu-hint) { flex: none; }
${B} .lw-cmdk-item[aria-disabled='true'] .lw-menu-hint { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 16px; }
${B} .lw-cmdk-empty { padding: 20px; text-align: center; color: var(--lw-text-mid); }
${B} .lw-cmdk-foot { display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--lw-line); font-size: 12px; color: var(--lw-text-mid); }

/* Empty hanging-protocol slots */
${B} .lw-empty-slots { position: absolute; inset: 2px 0; pointer-events: none; z-index: 4; }
${B} .lw-empty-slot { position: absolute; display: flex; align-items: center; justify-content: center; }
${B} .lw-empty-slot > span { padding: 4px 10px; border: 1px dashed #7C8889; border-radius: var(--lw-radius); font: 500 13px/18px var(--lw-font-ui); color: var(--lw-i-mid); background: #000; }

/* Tag that says which study a pane shows: words, icon and colour */
${B} .lw-vp-tag { display: inline-flex; align-items: center; gap: 6px; height: 22px; padding: 0 9px; border-radius: 7px; font: 650 12.5px/1 var(--lw-font-ui); text-shadow: none; color: var(--lw-i-text); background: var(--lw-i-tag); box-shadow: inset 0 0 0 1px currentColor; }
${B} .lw-vp-tag[data-relation='current'] { color: var(--lw-i-accent); }
${B} .lw-vp-tag[data-relation='prior'] { color: var(--lw-i-prior); }
${B} .lw-vp-tag:is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-i-warning); }

/* Worklist */
${B} .lw-wl { display: flex; flex-direction: column; height: 100vh; background: var(--lw-surface-1); color: var(--lw-text-high); }
${B} .lw-wl-head { display: flex; align-items: center; gap: 14px; height: 52px; padding: 0 12px; flex-shrink: 0; background: var(--lw-surface-2); border-bottom: 1px solid var(--lw-line); }
${B} .lw-vsep { width: 1px; height: 22px; background: var(--lw-line); flex-shrink: 0; }
${B} .lw-wl-title { margin: 0; font: 600 15px/20px var(--lw-font-ui); }
${B} .lw-wl-search { position: relative; display: flex; align-items: center; gap: 8px; width: min(460px, 40vw); height: 36px; margin-left: 8px; padding: 0 8px 0 10px; border-radius: var(--lw-radius); background: var(--lw-surface-1); border: 1px solid var(--lw-control); color: var(--lw-text-mid); }
${B} .lw-wl-search:focus-within { border-color: var(--lw-accent); }
${B} .lw-wl-search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 500 14px/20px var(--lw-font-ui); }
${B} .lw-wl-search input:focus-visible { outline: none; }
${B} .lw-wl-head-end { display: flex; align-items: center; gap: 4px; margin-left: auto; }
${B} .lw-wl-main { display: flex; flex: 1; min-height: 0; }
${B} .lw-wl-lists { display: flex; flex-direction: column; gap: 2px; width: 208px; flex-shrink: 0; padding: 10px 8px; overflow-y: auto; border-right: 1px solid var(--lw-line); }
${B} .lw-wl-lists-title { padding: 10px 8px 4px; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-wl-lists-title:first-child { padding-top: 0; }
${B} .lw-wl-list { display: flex; align-items: center; gap: 8px; width: 100%; min-width: 0; height: 32px; padding: 0 8px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${B} .lw-wl-list:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-wl-list[aria-current='true'] { background: var(--lw-accent-soft); color: var(--lw-text-high); }
${B} .lw-wl-list-row { display: flex; align-items: center; }
${B} .lw-wl-list-row:hover .lw-finding-act { opacity: 1; }
${B} .lw-wl-count { margin-left: auto; font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-wl-save { margin-top: auto; justify-content: flex-start; }
${B} .lw-wl-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: var(--lw-accent); flex-shrink: 0; }
${B} .lw-wl-center { display: flex; flex-direction: column; flex: 1; min-width: 0; }
${B} .lw-wl-filters { display: flex; align-items: center; gap: 6px; height: 46px; padding: 0 12px; flex-shrink: 0; overflow-x: auto; border-bottom: 1px solid var(--lw-line); }
${B} .lw-filter { height: 28px; padding: 0 11px; flex-shrink: 0; border-radius: 14px; border: 1px solid var(--lw-control); background: transparent; color: var(--lw-text-mid); font: 600 12px/16px var(--lw-font-ui); cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion), border-color var(--lw-motion); }
${B} .lw-filter:hover { color: var(--lw-text-high); background: var(--lw-surface-3); }
${B} .lw-filter[aria-pressed='true'] { color: var(--lw-accent-ink); background: var(--lw-accent); border-color: var(--lw-accent); }
${B} .lw-wl-total { margin-left: auto; padding-left: 12px; flex-shrink: 0; font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-wl-table-wrap { flex: 1; min-height: 0; overflow: auto; }
${B} .lw-wl-table { width: 100%; border-collapse: collapse; font-size: 13px; }
${B} .lw-wl-table thead th { position: sticky; top: 0; z-index: 1; height: 34px; padding: 0 12px; text-align: left; white-space: nowrap; background: var(--lw-surface-2); border-bottom: 1px solid var(--lw-line); font: 500 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-wl-sort { display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer; }
${B} .lw-wl-sort:hover, ${B} th[aria-sort] .lw-wl-sort { color: var(--lw-text-high); }
${B} .lw-flip-y { transform: scaleY(-1); }
${B} .lw-wl-table tbody tr { height: 36px; cursor: pointer; border-bottom: 1px solid color-mix(in srgb, var(--lw-line) 70%, transparent); }
${B} .lw-wl-table tbody tr:hover { background: var(--lw-surface-2); }
${B} .lw-wl-table tbody tr[aria-selected='true'] { background: var(--lw-accent-soft); box-shadow: inset 2px 0 0 var(--lw-accent); }
${B} .lw-wl-table td { padding: 0 12px; vertical-align: middle; }
${B} .lw-wl-table tr[data-opened='false'] .lw-wl-patient { font-weight: 600; }
${B} .lw-wl-status-col { width: 28px; padding-right: 0 !important; }
${B} .lw-wl-patient { font-weight: 500; min-width: 150px; overflow-wrap: anywhere; line-height: 18px; }
${B} .lw-wl-dim { color: var(--lw-text-mid); }
${B} .lw-wl-num { text-align: right !important; }
${B} .lw-nowrap { white-space: nowrap; }
${B} .lw-wl-mod { display: inline-flex; white-space: nowrap; padding: 0 5px; border-radius: 4px; background: var(--lw-surface-3); font: 500 12px/18px var(--lw-font-id); color: var(--lw-text-high); }
${B} .lw-wl-empty { padding: 32px; text-align: center; color: var(--lw-text-mid); }
${B} .lw-wl-preview { display: flex; flex-direction: column; width: 340px; flex-shrink: 0; background: var(--lw-surface-2); border-left: 1px solid var(--lw-line); }
${B} .lw-wl-preview-id { display: flex; flex-direction: column; gap: 3px; padding: 16px; border-bottom: 1px solid var(--lw-line); font-size: 12px; }
${B} .lw-wl-preview-name { font: 600 17px/22px var(--lw-font-ui); }
${B} .lw-wl-preview-study { margin-top: 8px; font-size: 13px; }
${B} .lw-wl-preview-body { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 16px; }
${B} .lw-wl-series, ${B} .lw-wl-priors { margin: 4px 0 18px; padding: 0; list-style: none; font-size: 12px; }
${B} .lw-wl-series li { display: grid; grid-template-columns: 24px minmax(36px, max-content) minmax(0, 1fr) auto; align-items: center; gap: 8px; height: 26px; }
${B} .lw-wl-series li > :first-child { text-align: right; }
${B} .lw-wl-priors label { display: grid; grid-template-columns: 18px 84px minmax(36px, max-content) minmax(0, 1fr); align-items: center; gap: 2px 8px; min-height: 30px; padding: 4px 6px; border-radius: var(--lw-radius); cursor: pointer; }
${B} .lw-wl-priors .lw-rel { grid-column: 2 / -1; }
${B} .lw-wl-priors label:hover { background: var(--lw-surface-3); }
${B} .lw-wl-priors input { accent-color: var(--lw-accent); width: 14px; height: 14px; }
${B} .lw-wl-mismatch { margin: 0 0 6px 32px; }
${B} .lw-wl-preview-foot { padding: 12px; border-top: 1px solid var(--lw-line); }
${B} .lw-w-full { width: 100%; }
${B} .lw-wl-foot { display: flex; align-items: center; gap: 16px; height: 26px; padding: 0 12px; flex-shrink: 0; background: var(--lw-surface-2); border-top: 1px solid var(--lw-line); font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-ok-dot { display: inline-block; width: 6px; height: 6px; margin-right: 6px; border-radius: 50%; background: var(--lw-ok); vertical-align: middle; }
${B} .lw-wl-reg { margin-left: auto; color: var(--lw-warning); }
${B} .lw-wl-desc { max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Narrow screens (1366 px laptops): drop the least-used columns so Description stays visible. */
@media (max-width: 1600px) {
  ${B} .lw-wl-opt { display: none; }
  ${B} .lw-wl-desc { max-width: 220px; }
}
@media (max-width: 1440px) {
  ${B} .lw-wl-lists { width: 168px; }
  ${B} .lw-wl-preview { width: 300px; }
  ${B} .lw-wl-table td, ${B} .lw-wl-table thead th { padding: 0 8px; }
  ${B} .lw-wl-desc { max-width: 180px; }
}
@media (max-width: 1400px) {
  ${B} .lw-wl-preview { width: 264px; }
  ${B} .lw-wl-table td, ${B} .lw-wl-table thead th { padding: 0 6px; }
}
@media (max-width: 1280px) {
  ${B} .lw-wl-lists { display: none; }
  ${B} .lw-wl-preview { width: 300px; }
}
@media (max-width: 1100px) {
  ${B} .lw-wl-preview { width: 236px; }
  ${B} .lw-wl-table td, ${B} .lw-wl-table thead th { padding: 0 5px; }
}

/* Viewport corner chips: derived series (overlays/DerivedSeriesBadge) and fusion (overlays/FusionControl) */
${B} .lw-dsb { display: inline-flex; align-items: center; gap: 2px; height: 24px; padding: 0 2px 0 0; border-radius: 12px; background: color-mix(in srgb, var(--lw-surface-2) 88%, transparent); border: 1px solid var(--lw-line); color: var(--lw-text-high); font: 500 12px/16px var(--lw-font-ui); pointer-events: auto; max-width: 260px; }
${B} .lw-dsb-tag { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 11px; font: 600 12px/16px var(--lw-font-id); color: var(--lw-text-high); }
${B} .lw-dsb[data-loaded='false'] .lw-dsb-tag { color: var(--lw-text-mid); }
${B} .lw-dsb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 4px; height: 20px; min-width: 20px; padding: 0 4px; border: 0; border-radius: 10px; background: transparent; color: var(--lw-text-mid); font: inherit; cursor: pointer; }
${B} .lw-dsb-btn:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-dsb-btn:focus-visible { outline: 2px solid var(--lw-accent); outline-offset: 1px; }
${B} .lw-dsb-load { padding: 0 10px; background: var(--lw-accent); color: var(--lw-accent-ink); }
${B} .lw-dsb-load:hover { background: var(--lw-accent); color: var(--lw-accent-ink); filter: brightness(1.1); }
${B} .lw-dsb-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; padding: 0 2px; }
${B} .lw-dsb-dim { color: var(--lw-text-mid); }
${B} .lw-fusion-chip { padding: 0 10px 0 0; height: 24px; color: var(--lw-text-high); }
${B} .lw-fusion-slider, .lw-menu .lw-fusion-slider { display: flex; align-items: center; gap: 8px; padding: 6px 10px 10px; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }
.lw-menu .lw-fusion-slider input { flex: 1; min-width: 160px; accent-color: var(--lw-accent); }

${B} .lw-fusion-badge { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font: 500 12px/14px var(--lw-font-ui); }
${B} .lw-fusion-badge-tag { padding: 1px 6px; border-radius: 4px; background: var(--lw-accent-soft); color: var(--lw-text-high); font-weight: 600; }
${B} .lw-fusion-badge-dim { opacity: .7; }

/* ECG, PDF, video and messages (nonImage/). Viewports are black in every theme. */
${B} .lw-item { display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; background: #000; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); text-align: left; }
${B} .lw-image-problems { position: absolute; inset: 2px 0; pointer-events: none; z-index: 5; }
${B} .lw-image-problems .lw-item { position: absolute; padding: 1px; background-clip: content-box; }
${B} .lw-image-problems .lw-btn { pointer-events: auto; }
${B} .lw-study-problem { position: absolute; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; background: var(--lw-surface-1); color: var(--lw-text-mid); font: 500 13px/19px var(--lw-font-ui); text-align: center; }
${B} .lw-study-problem h1 { color: var(--lw-text-high); font: 600 18px/24px var(--lw-font-ui); }
${B} .lw-study-problem p { max-width: 480px; }
${B} .lw-study-problem > div { display: flex; gap: 8px; margin-top: 6px; }
${B} .lw-study-missing { display: flex; flex-shrink: 0; align-items: center; justify-content: center; gap: 12px; padding: 4px 12px; background: var(--lw-surface-2); border-bottom: 1px solid var(--lw-warning); color: var(--lw-warning); font: 600 13px/18px var(--lw-font-ui); }
${B} .lw-notices { position: fixed; right: 16px; bottom: 36px; z-index: 1000; display: flex; flex-direction: column; gap: 8px; width: min(360px, calc(100vw - 32px)); pointer-events: none; }
${B} .lw-notice { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 10px 8px 10px 14px; background: var(--lw-surface-2); border: 1px solid var(--lw-line); border-left: 3px solid var(--lw-accent); border-radius: var(--lw-radius-lg); color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); pointer-events: auto; }
${B} .lw-notice[data-type='error'], ${B} .lw-notice[data-type='warning'] { border-left-color: var(--lw-warning); }
${B} .lw-volume-notice { position: absolute; display: flex; align-items: flex-end; justify-content: center; padding: 8px 8px 64px; }
${B} .lw-volume-notice > div { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; max-width: 100%; padding: 6px 10px; background: #000; border: 1px solid var(--lw-line); color: var(--lw-text-mid); font: 500 12px/17px var(--lw-font-ui); }
${B} .lw-volume-notice > div > div { flex: 1 1 200px; }
${B} .lw-volume-notice > [role='alert'] { border-color: var(--lw-warning); color: var(--lw-warning); font-size: 13px; }
${B} .lw-item-id { display: flex; flex-wrap: wrap; gap: 2px 12px; padding: 6px 10px; border-bottom: 1px solid var(--lw-line); font-size: 12px; }
${B} .lw-item-id strong { color: var(--lw-text-high); font-weight: 600; }
${B} .lw-item-msg { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 8px; padding: 16px; text-align: center; }
${B} .lw-item-msg > div { max-width: 460px; }
${B} .lw-item-msg > .lw-scan { width: 200px; }
${B} .lw-item-msg-name { color: var(--lw-text-high); font: 600 17px/22px var(--lw-font-ui); }
${B} .lw-item-msg-why { color: var(--lw-text-high); }
${B} .lw-item-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
${B} .lw-item-bar, ${B} .lw-item-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 6px 10px; }
${B} .lw-item-foot--ecg { max-height: 40%; overflow: auto; flex-shrink: 0; }
${B} .lw-ecg-warning { color: var(--lw-warning); }
${B} .lw-ecg-hidden { display: flex; flex-shrink: 0; gap: 1px; background: #000; }
${B} .lw-ecg-hidden button { flex: 1; min-height: 28px; padding: 4px 10px; border: 0; background: var(--lw-warning); color: #000; font: 600 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${B} .lw-ecg-scroll, ${B} .lw-pdf-scroll { flex: 1; min-height: 0; overflow: auto; scrollbar-gutter: stable; }
${B} .lw-ecg-scroll:focus-visible, ${B} .lw-pdf-scroll:focus-visible { outline: 1px solid var(--lw-accent); outline-offset: -1px; }
${B} .lw-ecg-scroll canvas { position: sticky; top: 0; left: 0; display: block; }
${B} .lw-ecg-names { position: sticky; left: 0; pointer-events: none; }
${B} .lw-ecg-name { position: absolute; left: 10px; right: 4px; transform: translateY(-50%); overflow-wrap: anywhere; color: var(--lw-text-high); font: 600 13px/15px var(--lw-font-ui); }
${B} .lw-ecg-note { display: block; color: var(--lw-text-mid); font-weight: 500; }
${B} .lw-pdf-scroll { padding: 8px 16px; }
${B} .lw-pdf-page { position: relative; margin: 0 auto 12px; background: #fff; }
${B} .lw-pdf-page canvas { width: 100%; height: 100%; display: block; }
${B} .lw-pdf-page > span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #1A1A1C; }
${B} .lw-item-body video { flex: 1; min-height: 0; width: 100%; object-fit: contain; }
${B} .lw-item-bar input[type='range'] { flex: 1; min-width: 80px; accent-color: var(--lw-accent); }

/* Viewport prompt (overlays/ViewportPrompt) */
${B} .lw-vprompt-wrap { display: flex; justify-content: center; padding: 8px 12px; pointer-events: none; }
${B} .lw-vprompt { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 12px; max-width: min(720px, 100%); padding: 10px 10px 10px 14px; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); border: 1px solid var(--lw-line); border-left: 3px solid var(--lw-accent); box-shadow: 0 8px 24px rgba(0,0,0,.35); color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); pointer-events: auto; }
${B} .lw-vprompt[data-type='warning'], ${B} .lw-vprompt[data-type='error'] { border-left-color: var(--lw-warning); }
${B} .lw-vprompt-icon { flex-shrink: 0; color: var(--lw-text-mid); }
${B} .lw-vprompt[data-type='warning'] .lw-vprompt-icon { color: var(--lw-warning); }
${B} .lw-vprompt-msg { flex: 1 1 240px; min-width: 0; }
${B} .lw-vprompt-actions { display: flex; gap: 6px; margin-left: auto; }

/* Preferences (settings/prefs.ts) */
body.leniewer-no-corner-text [data-cy^='viewport-overlay-'] { visibility: hidden; }
body.leniewer-no-corner-text [data-cy='viewport-pane'] { position: relative; }
body.leniewer-no-corner-text [data-cy='viewport-pane']::after {
  content: 'Corner text off'; position: absolute; left: 8px; bottom: 6px; z-index: 5;
  font: 500 12px/1 var(--lw-font-ui); color: var(--lw-i-mid); pointer-events: none;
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
