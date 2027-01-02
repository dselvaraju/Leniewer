import { PLANE_COLOURS } from './tokens';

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
/* The list of a right-click: two columns */
${B} .lw-vmenu { position: fixed; display: grid; grid-template-columns: 1fr 1fr; gap: 0 12px; align-items: start; max-height: calc(100vh - var(--lw-line-h, 0px) - 16px); overflow-y: auto; }
${B} .lw-vmenu-part + .lw-vmenu-part { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--lw-line); }
${B} .lw-vmenu-item { display: flex; align-items: center; gap: 9px; width: 100%; height: 30px; padding: 0 9px; border: 0; border-radius: 9px; background: transparent; color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${B} :is(.lw-vmenu, .lw-vmenu-item):focus { outline: none; }
${B} .lw-vmenu-item[data-focused='true'] { background: var(--lw-surface-3); }
${B} .lw-vmenu-item[data-active='true'] { color: var(--lw-accent); font-weight: 650; }
${B} .lw-vmenu-item[aria-disabled='true'] { color: var(--lw-text-mid); opacity: .45; background: transparent; cursor: not-allowed; }
${B} .lw-vmenu-icon { display: grid; place-items: center; flex: none; width: 16px; color: var(--lw-text-mid); }
${B} [data-active='true'] > .lw-vmenu-icon { color: inherit; }
${B} .lw-vmenu-hint { display: flex; align-items: center; gap: 8px; flex: none; margin-left: auto; font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-mid); }
${B} .lw-vmenu-hint kbd { min-width: 12px; font: inherit; text-align: center; color: var(--lw-text-high); }
/* Tool ring: it opens on the image, with the ground around it taking the press that closes it */
${B} :is(.lw-menu-ground, .lw-ring-ground) { position: fixed; inset: 0; z-index: 1000; touch-action: none; }
${B} .lw-ring {
  position: absolute; width: 232px; height: 232px; border-radius: 50%; outline: none; user-select: none;
  background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line), 0 14px 36px rgb(0 0 0 / .55); animation: lw-ring-in 140ms ease-out;
}
${B} .lw-ring-place {
  position: absolute; left: 84px; top: 84px; display: grid; place-items: center; align-content: center; gap: 3px; width: 64px; height: 64px; padding: 0;
  border: 0; border-radius: 24px; background: transparent; color: var(--lw-text-high); font: 600 12px/14px var(--lw-font-ui); text-align: center; cursor: pointer;
}
${B} .lw-ring-place > .lw-icon { color: var(--lw-text-mid); }
${B} .lw-ring-place[data-at='true'] { background: var(--lw-surface-3); }
${B} .lw-ring-place[data-active='true'] { background: var(--lw-accent); color: var(--lw-accent-ink); }
${B} .lw-ring-place[data-active='true'] > .lw-icon { color: inherit; }
${B} .lw-ring-place[aria-disabled='true'] { cursor: not-allowed; }
${B} .lw-ring-place[aria-disabled='true'] > * { opacity: .45; }
${B} .lw-ring-place:focus, ${B} .lw-dock-menu:focus { outline: none; }
${B} [data-keys='true'] > .lw-ring-place:focus { outline: 2px solid var(--lw-accent); outline-offset: -2px; }
${B} [data-keys='true'] > .lw-ring-place[data-active='true']:focus { outline-offset: 2px; }
${B} .lw-ring-core { border-radius: 50%; background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-mid); }
${B} .lw-ring-core[data-at='true'] { color: var(--lw-text-high); }
${B} .lw-ring-reason {
  position: absolute; transform: translateX(-50%); width: max-content; padding: 7px 12px; border-radius: 9px;
  background: var(--lw-surface-2); color: var(--lw-text-high); font: 500 12px/16px var(--lw-font-ui); text-align: center; box-shadow: inset 0 0 0 1px var(--lw-line), 0 6px 20px rgb(0 0 0 / .45);
}
${B} .lw-menu-sep { height: 1px; margin: 4px 6px; background: var(--lw-line); }

/* Scan line: Leniewer's loading signature, used instead of any spinner. It rests for .8 s: without a
   graphics card (remote desktops), drawing its movement held up the first image. */
${B} .lw-scan { position: relative; height: 2px; overflow: hidden; background: color-mix(in srgb, var(--lw-line) 60%, transparent); }
${B} .lw-scan > span { position: absolute; left: 0; top: 0; bottom: 0; background: var(--lw-accent); transition: width 160ms linear; }
${B} .lw-scan--prior > span { background: var(--lw-prior); }
${B} .lw-scan--sweep > span { width: 28%; animation: lw-sweep 1.1s cubic-bezier(.4,0,.2,1) .8s infinite; }
${B} .lw-loading {
  position: absolute; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
  background: var(--lw-surface-1); color: var(--lw-text-mid); font: 500 12px/16px var(--lw-font-ui);
}
${B} .lw-loading--inline { position: relative; inset: auto; min-height: 160px; background: transparent; }
${B} .lw-loading .lw-scan { width: 180px; }
${B} .lw-loading-mark { color: var(--lw-text-high); }

/* Tool band: the dock, and the bar for cine above it */
${B} .lw-band { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 8px; flex: none; height: 68px; padding: 0 8px; background: #000; }
${B} .lw-dock { position: relative; grid-column: 2; display: flex; align-items: center; gap: 2px; padding: 5px; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); }
${B} :is(.lw-dock-btn, .lw-dock-find) { display: grid; justify-items: center; align-content: center; gap: 2px; width: 64px; height: 46px; padding: 0; border: 0; border-radius: 12px; background: transparent; color: var(--lw-text-mid); font: 600 12px/15px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${B} :is(.lw-dock-btn, .lw-dock-find):hover, ${B} .lw-dock-btn[aria-expanded='true'] { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-dock-btn[data-active='true'] { background: var(--lw-accent); color: var(--lw-accent-ink); }
${B} .lw-dock-btn[aria-disabled='true'] { opacity: .45; cursor: not-allowed; }
${B} .lw-dock :focus-visible { outline-offset: 1px; }
${B} .lw-dock-line { flex: none; width: 1px; height: 30px; margin: 0 4px; background: var(--lw-line); }
${B} .lw-dock-find { display: flex; align-items: center; gap: 9px; width: auto; padding: 0 12px; background: var(--lw-surface-3); color: var(--lw-text-high); font-size: 14px; }
${B} .lw-dock-find small { color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-dock .lw-dock-small { width: 40px; height: 46px; border-radius: 12px; }
${B} .lw-dock .lw-dock-small .lw-icon { width: 19px; height: 19px; }
${B} .lw-tip-line { display: flex; align-items: center; }
${B} .lw-dock-menu { position: fixed; overflow-y: auto; animation: none; }
${B} .lw-dock-menu-part + .lw-dock-menu-part { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--lw-line); }
${B} .lw-dock-menu .lw-menu-item { width: 100%; border: 0; background: transparent; text-align: left; white-space: nowrap; }
${B} .lw-dock-menu .lw-menu-item > .lw-icon { color: var(--lw-text-mid); }
${B} .lw-dock-menu .lw-menu-item:is(:hover, :focus-visible):not([aria-disabled='true']) { background: var(--lw-surface-3); }
${B} .lw-dock-menu .lw-menu-item:focus-visible { outline-offset: -2px; }
${B} .lw-dock-menu .lw-menu-item[data-active='true'] { background: var(--lw-accent-soft); }
${B} .lw-dock-menu .lw-menu-item[data-active='true'] > .lw-icon { color: var(--lw-accent); }
${B} .lw-dock-menu .lw-menu-item[aria-disabled='true'] { opacity: .45; cursor: not-allowed; }
${B} .lw-menu-tick + .lw-menu-hint { margin-left: 0; }
${B} .lw-menu-tick { margin-left: auto; }
${B} .lw-cine { display: flex; align-items: center; justify-content: center; gap: 16px; flex: none; height: 40px; padding: 0 12px; background: #000; color: var(--lw-i-mid); font: 500 13px/18px var(--lw-font-ui); }
${B} .lw-match-bar { display: flex; align-items: center; justify-content: center; gap: 12px; flex: none; min-height: 40px; padding: 2px 12px; background: var(--lw-surface-1); color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); }
${B} .lw-match-bar small { color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-match-bar .lw-btn { min-height: 32px; }
${B} .lw-cine-rate { display: flex; align-items: center; gap: 10px; }
${B} .lw-cine-rate input { width: min(200px, 24vw); accent-color: var(--lw-i-accent); }
${B} .lw-cine .lw-btn { color: var(--lw-i-text); }
${B} .lw-cine .lw-btn:hover { background: #282E2F; color: var(--lw-i-text); }
${B}.lw-no-tool-names .lw-dock-btn { width: 44px; }
${B}.lw-no-tool-names .lw-dock-name { display: none; }
@media (min-width: 1200px) and (min-height: 900px) {
  ${B} .lw-band { height: 80px; }
  ${B} .lw-dock { padding: 6px; }
  ${B} .lw-dock-btn { width: 68px; }
  ${B} :is(.lw-dock-btn, .lw-dock-find), ${B} .lw-dock .lw-dock-small { height: 54px; }
}
@media (max-width: 1279px) {
  ${B} .lw-dock-btn { width: 54px; letter-spacing: -.03em; word-spacing: 0; }
  ${B} .lw-dock-btn[data-cy='leniewer.keyImage'] { width: 60px; }
  ${B} .lw-dock-find { display: grid; gap: 2px; width: 48px; padding: 0; background: transparent; color: var(--lw-text-mid); font-size: 12px; }
  ${B} :is(.lw-dock-find small, .lw-dock-long) { display: none; }
}

${B} .lw-icon { flex-shrink: 0; }

/* Measurements: a black edge all round, so they stay readable on white anatomy */
${B} .svg-layer:has(> :not(defs)) { filter: drop-shadow(1.25px 0 #000) drop-shadow(-1.25px 0 #000) drop-shadow(0 1.25px #000) drop-shadow(0 -1.25px #000); }

/* Crosshair: a little stronger than the engine draws it; twice that while it is dragged */
${B} .svg-layer line:is(${Object.values(PLANE_COLOURS).map(c => `[stroke='${c}']`).join(', ')})[stroke-width='1'] { stroke-width: 1.5; }

/* Dialog */
/* Whose images these are and the regulatory label are never dimmed, and no dialog lies over them */
${B} :is(.lw-cap, .lw-reg, .lw-line, .lw-wl-foot) { position: relative; z-index: 902; }
${B} .lw-dialog-overlay { position: fixed; inset: 0; z-index: 901; background: rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); }
${B} .lw-dialog {
  position: fixed; z-index: 901; left: calc(50% + var(--lw-column, 0px) / 2); top: calc(50% + var(--lw-line-h, 0px) / 2); transform: translate(-50%, -50%);
  max-height: calc(100vh - var(--lw-line-h, 0px) - 64px); display: flex; flex-direction: column; padding: 16px 20px 18px;
  background: var(--lw-surface-2); color: var(--lw-text-high); border: 1px solid var(--lw-line); border-radius: var(--lw-radius-card);
  box-shadow: 0 14px 36px rgb(0 0 0 / .55); animation: lw-fade var(--lw-motion); outline: none;
}
/* The engine's own dialog (DICOM tags): beside the identity too, never over it */
${B} > :has(+ [role='dialog']:not(.lw-dialog)).fixed.inset-0 { background: rgb(0 0 0 / .55); }
${B} > [role='dialog']:not(.lw-dialog) {
  left: calc(50% + var(--lw-column, 0px) / 2); top: calc(50% + var(--lw-line-h, 0px) / 2);
  max-width: min(768px, calc(100vw - var(--lw-column, 0px) - 32px)); max-height: calc(100vh - var(--lw-line-h, 0px) - 32px); overflow: auto;
}
${B} .lw-dialog-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
${B} .lw-dialog-title { margin: 0; outline: none; font: 650 16px/20px var(--lw-font-ui); }
${B} .lw-dialog-desc { margin: -6px 0 12px; color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-dialog-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--lw-line); }
/* Review and finish: whose report it is and the buttons stay, the middle scrolls. */
${B} .lw-review { padding: 0; overflow: hidden; background: var(--lw-surface-1); }
${B} .lw-review .lw-dialog-head { margin: 0; padding: 14px 14px 0 22px; }
${B} .lw-review-who { padding: 6px 22px 14px; border-bottom: 1px solid var(--lw-line); color: var(--lw-text-mid); font: 500 13px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${B} .lw-review-who > div { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 18px; }
${B} .lw-review-who > div > * { min-width: 0; }
${B} .lw-review-who strong { font: 700 20px/27px var(--lw-font-ui); color: var(--lw-text-high); }
${B} .lw-review-who b { font: 600 14px/20px var(--lw-font-id); color: var(--lw-text-high); }
${B} .lw-review-body { container-type: inline-size; flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 22px 18px; }
${B} .lw-review-notes { margin: 0; padding: 16px 0 0; background: var(--lw-surface-1); }
${B} .lw-review-notes[data-blocks='true'] { position: sticky; top: 0; z-index: 1; }
${B} .lw-review-notes[data-blocks='true'] + .lw-review-notes { padding-top: 6px; }
${B} .lw-review-note { display: flex; gap: 10px; padding: 9px 12px; border-radius: 10px; background: var(--lw-surface-2); font: 500 13px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${B} .lw-review-note + .lw-review-note { margin-top: 6px; }
${B} .lw-review-note > svg { flex: none; margin-top: 1px; color: var(--lw-text-mid); }
${B} .lw-review-note > div { flex: 1; min-width: 0; }
${B} .lw-review-note ul { margin: 3px 0 0; padding-left: 16px; color: var(--lw-text-mid); }
${B} .lw-review-note .lw-btn { flex: none; margin: -2px -4px -2px 0; }
${B} [data-blocks='true'] > .lw-review-note { background: color-mix(in srgb, var(--lw-warning) 13%, var(--lw-surface-1)); font-weight: 600; }
${B} [data-blocks='true'] > .lw-review-note > svg { color: var(--lw-warning); }
${B} .lw-review-parts { display: grid; gap: 20px 28px; padding-top: 18px; }
${B} .lw-review-parts > div { min-width: 0; }
${B} .lw-review-parts section + section { margin-top: 20px; }
${B} .lw-review-parts h3 { display: flex; align-items: center; justify-content: space-between; min-height: 32px; margin: 0 0 4px; font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-review-parts h3 .lw-btn { margin-right: -14px; }
${B} .lw-review-text { max-width: 72ch; margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: 400 15px/23px var(--lw-font-ui); }
${B} .lw-review-text[data-empty='true'] { color: var(--lw-text-mid); }
@container (min-width: 780px) {
  ${B} .lw-review-parts { grid-template-columns: minmax(0, 1fr) minmax(320px, 36%); }
}
${B} .lw-review-foot { display: flex; align-items: center; gap: 10px 18px; padding: 14px 22px 16px; border-top: 1px solid var(--lw-line); }
${B} .lw-review-say { flex: 1; min-width: 0; outline: none; font: 600 13px/18px var(--lw-font-ui); overflow-wrap: anywhere; }
${B} .lw-review-say [data-bad='true'] { color: var(--lw-warning); }
${B} .lw-review-say .lw-set-hint { display: block; font-weight: 400; }
${B} .lw-review-acts { display: flex; flex: none; gap: 8px; }
${B} .lw-review-acts .lw-btn { height: 38px; padding: 0 16px; }
@media (max-width: 700px) {
  ${B} .lw-review { width: calc(100vw - 16px) !important; max-height: calc(100vh - var(--lw-line-h, 0px) - 16px); }
  ${B} .lw-review .lw-dialog-head { padding: 10px 8px 0 14px; }
  ${B} .lw-review-who { padding: 2px 14px 10px; }
  ${B} .lw-review-body { padding: 0 14px 14px; }
  ${B} .lw-review-note { flex-wrap: wrap; }
  ${B} .lw-review-note > div { flex-basis: calc(100% - 27px); }
  ${B} .lw-review-note .lw-btn { margin: 0 0 2px 27px; }
  ${B} .lw-review-foot { flex-direction: column; align-items: stretch; padding: 10px 14px 14px; }
  ${B} .lw-review-acts { display: grid; grid-template-columns: 1fr 1fr; }
  ${B} .lw-review-acts .lw-btn { height: 44px; justify-content: center; }
  ${B} .lw-review-acts .lw-btn:is(.lw-btn--primary, .lw-review-back) { grid-column: 1 / -1; }
}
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
${B} .lw-two-texts :is(h3, p).lw-two-texts-head { display: flex; gap: 8px; margin: 0 0 8px; padding: 0; color: var(--lw-text-high); font: 600 13px/18px var(--lw-font-ui); outline: none; }
${B} .lw-two-texts { margin-bottom: 12px; }
${B} .lw-two-texts-head > svg { flex: none; color: var(--lw-warning); }
${B} .lw-two-texts-one { margin-bottom: 8px; padding: 8px 10px; border-radius: var(--lw-radius); background: var(--lw-surface-1); border: 1px solid var(--lw-line); }
${B} .lw-two-texts-one > span { display: block; margin-top: 6px; font-size: 12px; color: var(--lw-text-mid); }
${B} .lw-two-texts-one > p { margin: 0 0 6px; white-space: pre-wrap; overflow-wrap: anywhere; }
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
${B} .lw-settings { display: flex; flex-direction: column; height: min(560px, calc(100vh - var(--lw-line-h, 0px) - 156px)); }
${B} .lw-settings-main { display: flex; flex: 1; min-height: 0; }
${B} .lw-settings-nav { display: flex; flex-direction: column; gap: 2px; width: 184px; flex-shrink: 0; padding-right: 12px; border-right: 1px solid var(--lw-line); }
${B} .lw-settings-tab { height: 32px; padding: 0 10px; text-align: left; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); cursor: pointer; }
${B} .lw-settings-tab:hover { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-settings-tab[aria-current='true'] { background: var(--lw-accent-soft); color: var(--lw-text-high); }
${B} .lw-settings-body { flex: 1; min-height: 0; overflow-y: auto; padding: 0 6px 0 22px; }
@media (max-width: 640px) {
  ${B} .lw-settings-main { flex-direction: column; gap: 14px; }
  ${B} .lw-settings-nav { flex-flow: row wrap; width: auto; padding: 0 0 10px; border-right: 0; border-bottom: 1px solid var(--lw-line); }
  ${B} .lw-settings-body { padding: 0 4px 0 0; }
}
${B} .lw-set-section { margin-bottom: 18px; }
${B} .lw-set-title { margin: 0 0 2px; font: 600 12px/16px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-set-row { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 11px 0; border-bottom: 1px solid var(--lw-line); }
${B} .lw-set-row:last-child { border-bottom: 0; }
${B} .lw-set-label { font-size: 13px; color: var(--lw-text-high); }
${B} .lw-set-hint { margin: 2px 0 0; font-size: 12px; line-height: 17px; color: var(--lw-text-mid); }
${B} .lw-set-ring { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px 24px; padding: 11px 0; }
${B} .lw-set-ring label { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
${B} .lw-set-ring select { width: 150px; }
${B} .lw-set-lead { margin-bottom: 10px; }
${B} .lw-set-control { flex-shrink: 0; }
${B} .lw-shortcuts { display: grid; grid-template-columns: 1fr 1fr; column-gap: 28px; }
${B} .lw-shortcut-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px solid var(--lw-line); font-size: 13px; }
${B} .lw-shortcut-row { flex-wrap: wrap; }
${B} .lw-shortcut-shared { display: flex; align-items: flex-start; gap: 6px; flex-basis: 100%; font-size: 12px; line-height: 16px; color: var(--lw-warning); }
${B} .lw-shortcut-row[data-shared='true'] .lw-shortcut-key { border-color: var(--lw-warning); }
${B} .lw-shortcut-key {
  min-width: 84px; height: 26px; padding: 0 8px; border-radius: var(--lw-radius); cursor: pointer;
  font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-high); background: transparent; border: 1px solid var(--lw-control);
}
${B} .lw-shortcut-key:hover { background: var(--lw-surface-3); }
${B} .lw-shortcut-key[data-recording='true'] { border-color: var(--lw-accent); background: var(--lw-accent-soft); }
${B} .lw-about-id { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
${B} .lw-about-reg { margin-bottom: 18px; padding: 8px 12px; border-radius: var(--lw-radius); font-size: 13px; border: 1px solid color-mix(in srgb, var(--lw-warning) 45%, transparent); background: color-mix(in srgb, var(--lw-warning) 10%, transparent); }

/* Key images */
${B} .lw-keys { display: flex; flex-direction: column; padding: 4px 0 0; }
${B} .lw-keys-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
${B} .lw-keys-title { font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-keys-list { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
${B} .lw-keys-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 12px; }
${B} .lw-key-mark { display: inline-flex; color: var(--lw-warning); }

/* Findings card, and its rows (findings, key images, report) */
${B} .lw-card-col { position: relative; display: flex; flex: none; min-height: 0; padding: 8px 8px 0; background: #000; container-type: inline-size; }
${B} .lw-card { flex: 1; align-self: flex-start; min-width: 0; max-height: 100%; display: flex; flex-direction: column; overflow: hidden; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-high); }
${B} .lw-card-tabs { display: flex; flex: none; align-items: center; gap: 2px; padding: 10px 10px 8px; }
${B} .lw-card-tabs button { height: 32px; padding: 0 11px; border: 0; border-radius: 99px; background: transparent; color: var(--lw-text-mid); font: 650 13px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${B} .lw-card-tabs button:hover { color: var(--lw-text-high); }
${B} .lw-card-tabs [aria-selected='true'] { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-card-tabs .lw-card-close { display: grid; place-items: center; flex: none; width: 32px; margin-left: auto; padding: 0; }
@container (max-width: 300px) { ${B} .lw-card-tabs button { padding: 0 8px; font-size: 12.5px; } }
${B} .lw-card-tabs :focus-visible { outline-offset: -2px; }
${B} .lw-card-body { flex: 1; min-height: 0; overflow-y: auto; padding: 4px 12px 12px; }
${B} .lw-card-body h3 { position: sticky; top: -4px; z-index: 2; margin: 0 -2px; padding: 8px 4px 6px; background: var(--lw-surface-1); font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-card-body section + section h3 { margin-top: 18px; }
${B} .lw-card-body h3[data-relation='prior'] { color: var(--lw-prior); }
${B} .lw-card-body h3:is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-warning); }
${B} .lw-card-empty { margin: 4px 2px; font-size: 13px; line-height: 18px; color: var(--lw-text-mid); }
${B} .lw-finding { position: relative; display: flex; align-items: center; margin-bottom: 6px; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); }
${B} .lw-finding:is(:hover, :focus-within) { background: var(--lw-surface-3); }
${B} .lw-finding[data-selected='true'] { box-shadow: inset 0 0 0 2px var(--lw-accent); }
${B} .lw-finding[data-hidden='true'] :is(.lw-finding-pic, .lw-finding-label, .lw-finding-values, .lw-finding-where) { opacity: .55; }
${B} .lw-finding-main { display: flex; align-items: center; gap: 11px; flex: 1; min-width: 0; min-height: 52px; padding: 8px 12px; border: 0; border-radius: var(--lw-radius-lg); background: transparent; color: var(--lw-text-high); text-align: left; cursor: pointer; }
${B} .lw-finding-main:focus-visible { outline-offset: -2px; }
${B} .lw-finding-text { display: flex; flex-direction: column; min-width: 0; flex: 1; overflow-wrap: anywhere; }
${B} .lw-finding-label { font: 650 14px/19px var(--lw-font-ui); }
${B} .lw-finding-where { font-size: 12.5px; line-height: 16px; color: var(--lw-text-mid); }
${B} .lw-finding-values { display: flex; flex-wrap: wrap; gap: 0 12px; font: 600 14px/19px var(--lw-font-id); }
${B} .lw-finding-values[data-many='true'] { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); font-size: 13px; line-height: 18px; }
${B} .lw-finding-row { min-height: 72px; }
${B} .lw-finding-row .lw-finding-main { align-self: stretch; min-height: 72px; padding: 8px 12px 8px 8px; }
${B} .lw-finding-pic { position: relative; display: grid; place-items: center; flex: none; align-self: flex-start; width: 56px; height: 56px; border-radius: 8px; background: #000; color: var(--lw-i-mid); }
${B} .lw-finding-pic img { width: 56px; height: 56px; border-radius: 8px; animation: lw-fade var(--lw-motion); }
${B} .lw-finding-pic[data-kind='failed'] { color: var(--lw-i-warning); }
${B} .lw-finding-pic .lw-scan { position: absolute; left: 8px; right: 8px; bottom: 8px; }
${B} .lw-finding-mark { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border: 2px solid var(--lw-i-finding); border-radius: 50%; box-shadow: 0 0 0 1px #000, inset 0 0 0 1px #000; }
${B} .lw-finding-again { position: absolute; top: 8px; left: 8px; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 8px; background: transparent; cursor: pointer; }
${B} .lw-finding-note { font-size: 12.5px; line-height: 16px; color: var(--lw-text-high); }
${B} .lw-finding-tag { display: inline-flex; align-items: center; gap: 4px; margin-right: 8px; vertical-align: top; font-weight: 650; }
${B} .lw-finding-acts { position: absolute; top: 2px; right: 4px; display: flex; padding-left: 28px; background: linear-gradient(90deg, transparent, var(--lw-surface-3) 24px); opacity: 0; pointer-events: none; }
${B} .lw-finding:is(:hover, :focus-within, [data-hidden='true']) .lw-finding-acts { opacity: 1; pointer-events: auto; }
${B} .lw-finding[data-hidden='true']:not(:hover, :focus-within) .lw-finding-acts { background: none; }
${B} .lw-finding-acts .lw-finding-act { width: 28px; height: 26px; }
${B} .lw-finding[data-hidden='true'] .lw-finding-label { padding-right: 56px; }
@media (hover: none) {
  ${B} .lw-finding .lw-finding-acts { background: none; opacity: 1; pointer-events: auto; }
  ${B} .lw-finding-acts .lw-finding-act { width: 36px; height: 36px; }
  ${B} .lw-finding-row .lw-finding-text { padding-right: 72px; }
}
${B} .lw-finding-act { width: 30px; height: 30px; }
${B} .lw-finding-act:focus-visible { outline-offset: -2px; }
${B} .lw-pill { grid-column: 3; justify-self: end; display: flex; align-items: center; gap: 8px; height: 42px; padding: 0 8px 0 14px; border: 0; border-radius: 99px; background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-high); font: 650 13px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion); }
${B} .lw-pill:hover { background: var(--lw-surface-3); }
${B} .lw-pill i { min-width: 26px; padding: 0 7px; border-radius: 99px; background: var(--lw-surface-3); font: 600 13px/26px var(--lw-font-id); text-align: center; }
${B} .lw-pill [data-unsaved='true'] { color: var(--lw-warning); }
@media (max-width: 1279px) {
  ${B} .lw-band { grid-template-columns: auto minmax(0, 1fr); }
  ${B} .lw-dock { grid-column: 1; }
  ${B} .lw-pill { grid-column: 2; }
}

/* Reading screen: left column, panes, one band. The ground is black in both looks */
${B} .lw-shell { display: flex; height: 100vh; height: 100dvh; background: #000; overflow: hidden; }
${B} .lw-main { display: flex; flex-direction: column; flex: 1; min-width: 0; min-height: 0; }
${B} .lw-left { position: relative; display: flex; flex-direction: column; flex: none; min-height: 0; }
/* The capsule keeps its height and never scrolls. The films give way first, then the messages, which scroll by themselves */
${B} .lw-left-main { display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0; padding: 8px; overflow: clip; }
${B} .lw-left .lw-notice-slot { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
${B} .lw-left .lw-notice-slot:has(.lw-notice) { min-height: 58px; }
${B} .lw-left .lw-notice-slot:not(:has(.lw-notice)) { display: none; }
${B} .lw-reg { flex: none; display: flex; align-items: center; min-height: 40px; margin-bottom: 14px; padding: 2px 8px 2px 16px; color: var(--lw-i-warning); font: 650 12.5px/16px var(--lw-font-ui); }
${B} .lw-left[data-wide='true'] .lw-reg { min-height: 44px; }
${B} .lw-grip { position: absolute; top: 0; bottom: 0; z-index: 5; width: 8px; cursor: col-resize; touch-action: none; outline-offset: -2px; }
${B} .lw-grip[data-side='left'] { right: 0; }
${B} .lw-grip[data-side='right'] { left: 0; }
${B} .lw-grip::after { content: ''; position: absolute; top: calc(50% - 22px); left: 3px; width: 3px; height: 44px; border-radius: 3px; background: var(--lw-i-mid); opacity: 0; transition: opacity var(--lw-motion); }
${B} .lw-grip:is(:hover, :focus-visible, [data-dragging='true'])::after { opacity: 1; }

${B} .lw-cap { flex: none; padding: 12px; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); color: var(--lw-text-mid); font: 500 13px/18px var(--lw-font-ui); overflow-wrap: anywhere; }
${B} .lw-back { display: flex; align-items: center; gap: 4px; height: 24px; margin: -2px 0 6px -4px; padding: 0 6px 0 0; border: 0; border-radius: 8px; background: transparent; color: var(--lw-text-mid); font: 600 12.5px/18px var(--lw-font-ui); cursor: pointer; transition: color var(--lw-motion), background var(--lw-motion); }
${B} .lw-back:hover { color: var(--lw-text-high); }
${B} .lw-cap h1 { margin: 0 0 4px; font: 700 18px/22px var(--lw-font-ui); letter-spacing: -.01em; color: var(--lw-text-high); }
${B} .lw-cap h1 button { display: block; width: 100%; padding: 0; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; letter-spacing: inherit; text-align: left; overflow-wrap: anywhere; cursor: pointer; }
${B} .lw-cap h1 button:hover { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
${B} .lw-cap b { font-weight: 600; color: var(--lw-text-high); }
${B} .lw-cap .lw-id { font-family: var(--lw-font-id); letter-spacing: .01em; }
${B} .lw-cap dl { max-height: max(96px, 100vh - 560px); overflow-y: auto; overscroll-behavior: contain; margin: 8px 0 0; padding-top: 8px; border-top: 1px solid var(--lw-line); font-size: 12px; line-height: 16px; }
${B} .lw-cap dd { margin: 0 0 6px; color: var(--lw-text-high); }
@media (max-height: 699px) {
  ${B} .lw-cap { padding: 9px 11px; }
  ${B} .lw-cap h1 { font-size: 16px; line-height: 19px; }
  ${B} .lw-warn-chip { margin-top: 5px; padding: 4px 8px; font-size: 12px; line-height: 15px; }
}
${B} .lw-cap-empty { margin: 0; font: 600 14px/20px var(--lw-font-ui); color: var(--lw-text-high); }
${B} .lw-warn-chip { display: flex; align-items: flex-start; gap: 7px; width: 100%; margin-top: 8px; padding: 6px 9px; border: 0; border-radius: 9px; background: var(--lw-chip); color: var(--lw-chip-ink); font: 700 12.5px/16px var(--lw-font-ui); text-align: left; overflow-wrap: anywhere; cursor: pointer; }
${B} .lw-warn-chip span { min-width: 0; }
@media (min-width: 1600px) {
  ${B} .lw-left[data-wide='true'] .lw-cap { display: grid; grid-template-columns: 36px minmax(0, 1fr); column-gap: 12px; }
  ${B} .lw-left[data-wide='true'] .lw-cap > :is(.lw-warn-chip, :only-child) { grid-column: 1 / -1; }
  ${B} .lw-left[data-wide='true'] .lw-cap-empty { align-self: center; }
  ${B} .lw-left[data-wide='true'] .lw-back { display: grid; place-items: center; width: 36px; height: 36px; margin: 0; padding: 0; border-radius: 50%; background: var(--lw-surface-3); color: var(--lw-text-high); }
  ${B} .lw-left[data-wide='true'] .lw-back span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
}

/* The capsule as a line: focus view, and windows under 1024 px */
${B} .lw-line { flex: none; background: #000; color: var(--lw-i-mid); font: 500 13px/18px var(--lw-font-ui); }
${B} .lw-line-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0 14px; min-height: 36px; padding: 3px 6px 3px 12px; }
${B} .lw-line-row > * { min-width: 0; overflow-wrap: anywhere; }
${B} .lw-line h1 { margin: 0; font: 700 15px/20px var(--lw-font-ui); color: var(--lw-i-text); }
${B} .lw-line .lw-id { font-family: var(--lw-font-id); color: var(--lw-i-text); }
${B} .lw-line-empty { color: var(--lw-i-text); font-weight: 600; }
${B} .lw-line .lw-warn-chip { width: auto; margin: 2px 0; padding: 4px 9px; }
${B} .lw-line-label { margin-left: auto; color: var(--lw-i-warning); font: 650 12.5px/16px var(--lw-font-ui); }
${B} .lw-line .lw-back { margin: 0 0 0 -6px; }
${B} .lw-line .lw-btn--secondary { height: 28px; border-radius: 99px; font-size: 12.5px; }
${B} .lw-line .lw-notices { flex-flow: row wrap; justify-content: center; padding: 0 8px 6px; }
${B} .lw-line .lw-notices .lw-notice { max-width: 100%; }
${B} .lw-left--drawer { width: 168px; padding: 8px 0 0 8px; }
${B} .lw-dock-btn { position: relative; }
${B} .lw-dock-btn i { position: absolute; top: 2px; right: 6px; min-width: 16px; padding: 0 4px; border-radius: 99px; background: var(--lw-surface-3); color: var(--lw-text-high); font: 600 11px/16px var(--lw-font-id); text-align: center; }
@media (max-width: 1023px) { ${B} .lw-band { display: flex; justify-content: center; } }
${B} .lw-dock-btn [data-unsaved='true'] { color: var(--lw-warning); }

${B} .lw-strip { flex: 0 1000 auto; min-height: 48px; display: flex; flex-direction: column; overflow: hidden; border-radius: var(--lw-radius-card); background: var(--lw-surface-1); box-shadow: inset 0 0 0 1px var(--lw-line); }
${B} .lw-strip-scroll { padding: 10px 8px; overflow-y: auto; }
${B} .lw-strip-none { margin: 0; padding: 4px; font-size: 13px; line-height: 18px; color: var(--lw-text-mid); }
${B} .lw-strip-study + .lw-strip-study { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--lw-line); }
${B} .lw-strip h2 { display: flex; align-items: center; gap: 6px; margin: 0; padding: 0 4px; font: 650 13px/18px var(--lw-font-ui); color: var(--lw-text-high); }
${B} .lw-strip-study[data-relation='prior'] h2 { color: var(--lw-prior); }
${B} .lw-strip-study:is([data-relation='different'], [data-relation='unconfirmed']) h2 { color: var(--lw-warning); }
${B} .lw-strip-count { margin-left: auto; min-width: 20px; padding: 0 6px; border-radius: 99px; background: var(--lw-surface-3); color: var(--lw-text-high); font: 600 12px/18px var(--lw-font-id); text-align: center; }
${B} .lw-strip-study > p { display: flex; flex-direction: column; margin: 0 0 7px; padding: 0 4px; font-size: 12px; line-height: 16px; color: var(--lw-text-mid); }
${B} .lw-films { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
${B} .lw-strip[data-wide='true'] .lw-films { grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); }
${B} .lw-film { position: relative; display: flex; flex-direction: column; justify-content: flex-start; min-width: 0; padding: 0; border: 0; border-radius: var(--lw-radius-lg); overflow: hidden; background: var(--lw-surface-2); color: var(--lw-text-high); text-align: left; cursor: pointer; }
${B} .lw-film:hover { background: var(--lw-surface-3); transition: background var(--lw-motion); } /* under the pointer only: fading as films were marked shown held up the first image */
${B} .lw-film[data-shown='true'] { box-shadow: 0 0 0 1px var(--lw-control); }
${B} .lw-film[data-active='true'] { background: var(--lw-accent); box-shadow: 0 0 0 2px var(--lw-accent); }
${B} .lw-film[data-dragging='true'] { opacity: .6; }
${B} .lw-film-img { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 76px; background: #000; }
@media (min-width: 1600px) { ${B} .lw-film-img { height: 86px; } }
${B} .lw-film-img img { width: 100%; height: 100%; object-fit: contain; }
${B} .lw-film-empty { padding: 0 8px; text-align: center; font: 600 13px/16px var(--lw-font-ui); color: var(--lw-i-mid); }
${B} .lw-film-load { position: absolute !important; left: 0; right: 0; bottom: 0; height: 3px; }
${B} .lw-film-load > span { background: var(--lw-i-accent); }
${B} .lw-film-label { display: flex; justify-content: space-between; gap: 6px; padding: 3px 8px 5px; font: 600 12px/16px var(--lw-font-ui); }
${B} .lw-film-label .lw-mono { flex: none; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }
${B} .lw-film[data-active='true'] :is(.lw-film-label, .lw-mono, .lw-match-note) { color: var(--lw-accent-ink); }
${B} .lw-film > .lw-match-note { padding: 0 8px 6px; }
${B} .lw-thumb-name { word-spacing: .12em; }
/* These break at a space or a joining mark. A longer word ends in an ellipsis; the tooltip has it whole */
${B} :is(.lw-thumb-name, .lw-strip-desc, .lw-tray-row-desc) { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; overflow-wrap: normal; }
${B} .lw-thumb-notice { position: absolute; top: 6px; right: 6px; color: var(--lw-i-warning); }
${B} .lw-tray-gap { display: block; }
${B} .lw-tray-row { display: flex; flex-direction: column; width: 100%; margin-top: 4px; padding: 6px 8px; border: 0; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); color: var(--lw-text-high); font: 500 12px/16px var(--lw-font-ui); cursor: pointer; text-align: left; }
${B} .lw-tray-row:hover { background: var(--lw-surface-3); }
${B} :is(.lw-tray-row, .lw-tray-mismatch) .lw-rel { white-space: normal; }
${B} .lw-tray-row .lw-mono { color: var(--lw-text-mid); font-size: 12px; }
${B} .lw-tray-mismatch { display: flex; flex-direction: column; gap: 2px; margin-top: 4px; padding: 6px 8px; border-radius: var(--lw-radius-lg); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lw-warning) 45%, transparent); font-size: 12px; line-height: 16px; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${B} .lw-match-note { padding: 0 4px 6px; overflow-wrap: anywhere; font-size: 12px; line-height: 16px; color: var(--lw-text-mid); }
${B} .lw-rel { font-size: 12px; white-space: nowrap; color: var(--lw-text-mid); }
${B} .lw-rel[data-relation='prior'] { color: var(--lw-prior); }
${B} :is(.lw-match-note, .lw-rel):is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-warning); }
${B} .lw-tray-row-desc { font-weight: 600; }

/* Layout picker */
${B} .lw-grid-pick { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 6px; }
${B} .lw-grid-cell { height: 26px; padding: 0; border-radius: 3px; border: 1px solid var(--lw-line); background: var(--lw-surface-1); cursor: pointer; }
${B} .lw-grid-cell[data-on='true'] { background: var(--lw-accent-soft); border-color: var(--lw-accent); }
${B} .lw-grid-size { grid-column: 1 / -1; padding: 4px 2px 2px; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }

/* Command palette */
${B} .lw-cmdk { padding: 0; overflow: hidden; }
${B} .lw-cmdk .lw-dialog-head { display: none; }
${B} .lw-cmdk-input { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 14px; border-bottom: 1px solid var(--lw-line); color: var(--lw-text-mid); }
${B} .lw-cmdk-input input { flex: 1; height: 100%; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 500 15px/20px var(--lw-font-ui); }
${B} .lw-cmdk-list { max-height: min(420px, calc(100vh - var(--lw-line-h, 0px) - 200px)); overflow-y: auto; padding: 6px; }
${B} .lw-cmdk-group { padding: 8px 10px 4px; font: 600 12px/14px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-cmdk-item { display: flex; align-items: center; gap: 10px; width: 100%; height: 34px; padding: 0 10px; border: 0; border-radius: var(--lw-radius); background: transparent; color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${B} .lw-cmdk-item[data-selected='true'] { background: var(--lw-surface-3); box-shadow: inset 2px 0 0 var(--lw-accent); }
${B} .lw-cmdk-item .lw-menu-hint { margin-left: auto; font: 500 12px/1 var(--lw-font-id); color: var(--lw-text-mid); }
${B} .lw-cmdk-item[aria-disabled='true'] { color: var(--lw-text-mid); cursor: not-allowed; }
${B} .lw-cmdk-item > span:not(.lw-menu-hint) { flex: none; }
${B} .lw-cmdk-item[aria-disabled='true'] .lw-menu-hint { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 16px; }
${B} .lw-cmdk-empty { padding: 20px; text-align: center; color: var(--lw-text-mid); }
${B} .lw-cmdk-foot { display: flex; gap: 14px; padding: 8px 14px; border-top: 1px solid var(--lw-line); font-size: 12px; color: var(--lw-text-mid); }

/* Worklist */
${B} .lw-vsep { width: 1px; height: 22px; background: var(--lw-line); flex-shrink: 0; }
${B} .lw-flip-y { transform: scaleY(-1); }
${B} .lw-nowrap { white-space: nowrap; }
${B} .lw-w-full { width: 100%; }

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


/* Studies that did not open */
${B} .lw-study-problem { position: absolute; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; background: var(--lw-surface-1); color: var(--lw-text-mid); font: 500 13px/19px var(--lw-font-ui); text-align: center; }
${B} .lw-study-problem h1 { color: var(--lw-text-high); font: 600 18px/24px var(--lw-font-ui); }
${B} .lw-study-problem p { max-width: 480px; }
${B} .lw-study-problem > div { display: flex; gap: 8px; margin-top: 6px; }
${B} .lw-study-missing { display: flex; flex-shrink: 0; align-items: center; justify-content: center; gap: 12px; padding: 4px 12px; background: var(--lw-surface-2); border-bottom: 1px solid var(--lw-warning); color: var(--lw-warning); font: 600 13px/18px var(--lw-font-ui); }
${B} .lw-notices { position: fixed; right: 16px; bottom: 36px; z-index: 1000; display: flex; flex-direction: column; gap: 8px; width: min(360px, calc(100vw - 32px)); pointer-events: none; }
${B} .lw-notice-slot { flex: none; }
${B} .lw-notice-slot:empty { display: none; }
${B} .lw-notices[data-in-column='true'] { position: static; width: auto; }
${B} .lw-notices[data-in-column='true']:empty { display: none; }
${B} .lw-notices[data-in-column='true'] .lw-notice { padding: 8px 4px 8px 10px; font-size: 12.5px; line-height: 17px; overflow-wrap: anywhere; }
${B} .lw-notice { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; padding: 10px 8px 10px 14px; background: var(--lw-surface-2); border: 1px solid var(--lw-line); border-left: 3px solid var(--lw-accent); border-radius: var(--lw-radius-lg); color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); pointer-events: auto; }
${B} .lw-notice[data-type='error'], ${B} .lw-notice[data-type='warning'] { border-left-color: var(--lw-warning); }

/* Viewport prompt (overlays/ViewportPrompt) */
${B} .lw-vprompt-wrap { display: flex; justify-content: center; padding: 8px 12px; pointer-events: none; }
${B} .lw-vprompt { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 12px; max-width: min(720px, 100%); padding: 10px 10px 10px 14px; border-radius: var(--lw-radius-lg); background: var(--lw-surface-2); border: 1px solid var(--lw-line); border-left: 3px solid var(--lw-accent); box-shadow: 0 8px 24px rgba(0,0,0,.35); color: var(--lw-text-high); font: 500 13px/18px var(--lw-font-ui); pointer-events: auto; }
${B} .lw-vprompt[data-type='warning'], ${B} .lw-vprompt[data-type='error'] { border-left-color: var(--lw-warning); }
${B} .lw-vprompt-icon { flex-shrink: 0; color: var(--lw-text-mid); }
${B} .lw-vprompt[data-type='warning'] .lw-vprompt-icon { color: var(--lw-warning); }
${B} .lw-vprompt-msg { flex: 1 1 240px; min-width: 0; }
${B} .lw-vprompt-actions { display: flex; gap: 6px; margin-left: auto; }


@keyframes lw-sweep { 0% { transform: translateX(-100%); } 100% { transform: translateX(360%); } }
@keyframes lw-ring-in { from { opacity: 0; transform: scale(.92); } }
@keyframes lw-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  ${B} *, ${B} *::before, ${B} *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
  ${B} .lw-scan--sweep > span { animation: none; width: 100%; opacity: .5; }
}
`;
