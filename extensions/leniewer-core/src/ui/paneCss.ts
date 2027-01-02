/**
 * Panes: frame, corner text, tags, and the messages that stand in for an
 * image. Black in both looks. The markup around each picture is the engine's,
 * so what it brings is replaced here by name.
 */
const B = 'body.leniewer';
const GRID = `${B} [data-cy='viewport-grid']`;
const PANE = `${B} [data-cy='viewport-pane']`;
const OUTLINE = 'text-shadow: 1px 0 #000, -1px 0 #000, 0 1px #000, 0 -1px #000, 0 0 4px #000;';

export const paneCss = `
/* Frame: accent on the active pane, a grey edge on the others, none on a single pane */
${B} .lw-panes { background: #000; outline-offset: -2px; }
${B} .lw-panes > div:has(> [data-cy='viewport-grid']) { height: 100%; border: 0; }
${GRID} > * { border: 0 !important; transition: none; }
${GRID} > * > :last-child { border-radius: 0; border: 0; box-shadow: inset -1px -1px 0 #2A3031; z-index: 6; }
${GRID} > * > .border-highlight:last-child { box-shadow: inset 0 0 0 2px var(--lw-i-accent); }
${GRID} > :only-child > :last-child { box-shadow: none; }
${GRID} > [data-lw-drop] > :last-child { box-shadow: none; border: 2px dashed var(--lw-i-accent) !important; }
${PANE} { position: relative; background: #000; padding: 2px calc(2px + var(--lw-rail)) 2px 2px; }
${GRID} > :only-child [data-cy='viewport-pane'] { padding: 0 var(--lw-rail) 0 0; }

/* Slice rail: its own room beside every image, never over one */
${B} .lw-panes { --lw-rail: 0px; }
${B} .lw-panes[data-rails='wide'] { --lw-rail: 24px; }
${B} .lw-panes[data-rails='narrow'] { --lw-rail: 16px; }
${PANE} :has(> [aria-label='Image navigation scrollbar']) { display: none; }
${B} .lw-rails { position: absolute; inset: 0; z-index: 7; pointer-events: none; }
${B} .lw-rail-pane { position: absolute; display: flex; flex-direction: column; align-items: flex-end; padding: 2px; }
${B} .lw-rails[data-single='true'] .lw-rail-pane { padding: 0; }
${B} .lw-rail { position: relative; flex: 1 1 0; min-height: 0; width: var(--lw-rail); pointer-events: auto; cursor: pointer; touch-action: none; }
${B} .lw-rail:focus-visible { outline: 2px solid var(--lw-i-accent); outline-offset: -2px; }
${B} .lw-rail > span { position: absolute; }
${B} .lw-rail-track { left: 9px; top: 14px; bottom: 14px; width: 4px; border-radius: 4px; background: var(--lw-i-track); }
${B} .lw-rail-loaded { left: 9px; width: 4px; background: var(--lw-i-loaded); }
${B} .lw-rail-failed { left: 7px; width: 8px; height: 3px; margin-top: -1.5px; background: var(--lw-i-warning); box-shadow: 0 0 0 1px #000; }
${B} .lw-rail-finding { left: -1px; width: 6px; height: 6px; margin-top: -3px; border-radius: 50%; background: var(--lw-i-finding); }
${B} .lw-rail-key { left: 17px; width: 5px; height: 5px; margin-top: -2.5px; transform: rotate(45deg); background: var(--lw-i-key); }
${B} .lw-rail-thumb { left: 6px; width: 10px; height: 28px; margin-top: -14px; border: 2px solid var(--lw-i-accent); border-radius: 8px; background: #000; box-shadow: 0 0 0 1px #000; pointer-events: none; }
${B} .lw-rail[data-active='true'] .lw-rail-thumb { background: var(--lw-i-accent); }
${B} .lw-panes[data-rails='narrow'] :is(.lw-rail-track, .lw-rail-loaded) { left: 7px; width: 3px; }
${B} .lw-panes[data-rails='narrow'] .lw-rail-failed { left: 5px; width: 7px; }
${B} .lw-panes[data-rails='narrow'] .lw-rail-finding { width: 5px; height: 5px; margin-top: -2.5px; }
${B} .lw-panes[data-rails='narrow'] .lw-rail-key { left: 12px; width: 4px; height: 4px; }
${B} .lw-panes[data-rails='narrow'] .lw-rail-thumb { left: 4px; width: 9px; }
${B} .lw-rail-link { flex: none; display: grid; place-items: center; width: var(--lw-rail); height: 24px; margin-top: 4px; padding: 0; border: 0; border-radius: 6px; pointer-events: auto; cursor: pointer; color: var(--lw-i-mid); background: none; box-shadow: inset 0 0 0 1px currentColor; }
${B} .lw-rail-link[aria-pressed='true'] { color: #000; background: var(--lw-i-accent); box-shadow: none; }
${B} .lw-rail-link:focus-visible { outline: 2px solid var(--lw-i-text); outline-offset: -2px; }
${PANE} .viewport-wrapper { container-type: size; }

/* Corner text */
${PANE} .viewport-overlay { max-width: calc(50% - 20px); color: var(--lw-i-text); font: 500 12.5px/16px var(--lw-font-id); font-variant-numeric: tabular-nums; ${OUTLINE} }
${PANE} .viewport-overlay :is([data-part], .lw-fusion-badge > span) { max-width: 100%; overflow: visible; white-space: normal; overflow-wrap: anywhere; }
${PANE} .orientation-marker-value { color: var(--lw-i-text); ${OUTLINE} }
${PANE} .viewport-overlay.overlay-top { top: 8px; }
${PANE} .viewport-overlay.overlay-bottom { bottom: 7px; }
${PANE} .viewport-overlay.left-viewport { left: 9px; }
${PANE} .viewport-overlay.right-viewport-scrollbar { right: 9px; }
${B} .lw-corner { display: flex; flex-direction: column; align-items: flex-start; }
${B} :is(.lw-corner--tr, .lw-corner--br) { align-items: flex-end; text-align: right; }
${B} .lw-corner [data-part='name'] { font-weight: 600; }
${B} .lw-corner [data-part='plane'] { font: 650 14px/18px var(--lw-font-ui); }
${B} .lw-corner [data-part='view'] { font: 600 15px/19px var(--lw-font-id); }
${B} .lw-corner [data-part='together'] { white-space: normal; font-family: var(--lw-font-ui); }
${B} .lw-corner [data-part='together'] > .lw-icon { display: inline; margin-right: 5px; vertical-align: -2px; }
${B} .lw-corner [data-part='together'] > span { display: inline; white-space: normal; }
${B} .lw-corner [data-part='together'][data-state='noSlice'] { color: var(--lw-i-warning); }
${B} .lw-corner [data-part='together'] > .lw-short { display: none; }
${B} .lw-corner [data-part='mini'] { display: none; font-size: 11px; line-height: 14px; }
${B} .lw-corner > :is(.lw-vp-tag, .lw-key-badge, .lw-fusion-badge) { margin-bottom: 4px; }
${B} .lw-chips { display: flex; flex-direction: column; align-items: inherit; gap: 4px; text-shadow: none; }
${B} .lw-chips > span { display: contents; }
${B} .lw-chips .lw-dsb { margin-bottom: 4px; }

/* X-ray and ultrasound: a line above and a line below, clear of the image */
${PANE}[data-place='lines'] .viewport-overlay:has(.lw-corner--line) { max-width: calc(100% - 18px); }
${PANE}[data-place='sides'] .viewport-overlay { max-width: var(--lw-side, calc(50% - 20px)); }
${PANE}[data-place='lines'] .ViewportOrientationMarkers .top-mid { top: calc(var(--lw-lines) + 2px); }
${PANE}[data-place='lines'] .overlay-top { top: 4px; }
${PANE}[data-place='lines'] .overlay-bottom { bottom: 4px; }
${B} .lw-corner--line { flex-flow: row wrap; align-items: center; gap: 0 14px; }
${B} .lw-corner--line > :is(.lw-vp-tag, .lw-key-badge, .lw-fusion-badge) { margin: 0; min-height: 20px; }
${B} .lw-corner--line .lw-chips .lw-dsb { margin: 0; }
${B} .lw-corner--line > .lw-fusion-badge { flex-direction: row; }

/* Narrow planes: the plane, the name and the ID in one line each, clear of the head. The capsule has the name
   whole; with more than one person open the capsule may name another, so then it wraps here */
@container (max-width: 640px) {
  ${B} .lw-corner--plane :is([data-part='date'], [data-part='born'], [data-part='place'], [data-part='series'], [data-part='desc'], [data-part='thick'], [data-part='tech']) { display: none; }
  ${PANE} .viewport-overlay:has(> * > .lw-corner--plane.lw-corner--tl) { max-width: calc(100% - 18px); }
  ${PANE} .viewport-overlay .lw-corner--plane [data-part='name'] { max-width: calc(50cqw - 29px); }
  ${B}:not(.lw-several-people) [data-cy='viewport-pane'] .viewport-overlay .lw-corner--plane [data-part='name'] { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
}
@container (max-width: 419px) {
  ${B} .lw-corner .lw-vp-tag { height: auto; min-height: 22px; padding: 3px 7px; gap: 5px; font-size: 12px; line-height: 14px; white-space: normal; }
  ${B} .lw-corner .lw-vp-tag > span { white-space: normal; }
  ${B} .lw-corner .lw-vp-gap { display: block; }
  ${B} .lw-corner .lw-vp-gap > span { position: absolute; opacity: 0; }
}

/* Small panes give up the least needed first; name, ID and tag stay */
@container (max-width: 520px) or (max-height: 380px) {
  ${B} .lw-corner :is([data-part='place'], [data-part='tech']) { display: none; }
}
@container (max-width: 460px) or (max-height: 340px) {
  ${B} .lw-corner [data-part='born'] { display: none; }
}
@container (max-width: 419px) or (max-height: 319px) {
  ${B} .lw-corner :is([data-part='thick'], [data-part='desc']) { display: none; }
}
@container (max-width: 259px) or (max-height: 199px) {
  ${B} .lw-corner { font-size: 11px; line-height: 14px; }
  ${B} .lw-corner :is([data-part='series'], [data-part='date'], [data-part='wl'], [data-part='zoom'], [data-part='n']) { display: none; }
  ${B} .lw-corner [data-part='mini'] { display: inline; }
  ${B} .lw-corner [data-part='together'] > .lw-long { display: none; }
  ${B} .lw-corner [data-part='together'] > .lw-short { display: inline; }
  ${B} .lw-corner .lw-vp-gap { display: none; }
  ${B} .lw-corner .lw-vp-tag { min-height: 18px; padding: 1px 6px; font-size: 11px; }
}
@container (max-width: 149px) or (max-height: 119px) {
  ${B} .lw-corner :is([data-part='mini'], [data-part='together']) { display: none; }
}

/* Tag that says which study a pane shows: words, icon and colour */
${B} .lw-vp-tag { display: inline-flex; align-items: center; gap: 6px; flex: none; height: 22px; padding: 0 9px; border-radius: 7px; font: 650 12.5px/1 var(--lw-font-ui); text-shadow: none; white-space: nowrap; color: var(--lw-i-text); background: var(--lw-i-tag); box-shadow: inset 0 0 0 1px currentColor; }
${B} .lw-vp-tag[data-relation='current'] { color: var(--lw-i-accent); }
${B} .lw-vp-tag[data-relation='prior'] { color: var(--lw-i-prior); }
${B} .lw-vp-tag:is([data-relation='different'], [data-relation='unconfirmed']) { color: var(--lw-i-warning); }
${B} .lw-key-badge { display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 7px; color: var(--lw-i-key); background: var(--lw-i-tag); box-shadow: inset 0 0 0 1px currentColor; text-shadow: none; font: 600 12px/16px var(--lw-font-ui); }
${B} .lw-fusion-badge { display: flex; flex-direction: column; align-items: inherit; gap: 0 10px; }
${B} .lw-fusion-badge-tag { font-weight: 600; }
${B} .lw-fusion-badge-dim { color: var(--lw-i-mid); }

/* T: corner text off. The tag stays, and whose image it is while another patient is open */
${B}.leniewer-no-corner-text .viewport-overlay { visibility: hidden; }
${B}.leniewer-no-corner-text .viewport-overlay :is(.lw-vp-tag, .lw-chips, [data-part='plane'], [data-part='together']),
${B}.leniewer-no-corner-text.lw-several-people .viewport-overlay :is([data-part='name'], [data-part='id']) { visibility: visible; }
${B}.leniewer-no-corner-text .viewport-wrapper::after {
  content: 'Corner text off' var(--lw-corner-key, ''); position: absolute; left: 9px; bottom: 7px; z-index: 5; pointer-events: none;
  font: 500 12px/16px var(--lw-font-ui); color: var(--lw-i-mid); ${OUTLINE}
}

/* Slots that nothing filled */
${B} .lw-empty-slots { position: absolute; inset: 0; pointer-events: none; z-index: 4; }
${B} .lw-empty-slot { position: absolute; display: flex; align-items: center; justify-content: center; padding: 12px; text-align: center; }
${B} .lw-empty-slot > span { font: 500 14px/20px var(--lw-font-ui); color: var(--lw-i-mid); }

/* ECG, PDF, video and messages (nonImage/) */
${B} .lw-item { position: relative; display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; background: #000; color: var(--lw-i-mid); font: 500 13px/18px var(--lw-font-ui); text-align: left; }
${B} .lw-image-problems { position: absolute; inset: 0; pointer-events: none; z-index: 5; }
${B} .lw-image-problems .lw-item { position: absolute; background-clip: content-box; padding: 2px calc(2px + var(--lw-rail)) 2px 2px; }
${B} .lw-image-problems[data-single='true'] .lw-item { padding: 0 var(--lw-rail) 0 0; }
${B} .lw-image-problems .lw-btn { pointer-events: auto; }
${B} .lw-item-id { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 14px; padding: 7px 9px; color: var(--lw-i-text); font: 500 12.5px/16px var(--lw-font-id); }
${B} .lw-item-id > * { overflow-wrap: anywhere; min-width: 0; }
${B} .lw-report-values { flex: none; display: flex; flex-wrap: wrap; gap: 2px 6px; max-height: 112px; overflow: auto; margin: 0; padding: 5px 22px 5px 5px; list-style: none; color: var(--lw-i-text); font: 500 12.5px/16px var(--lw-font-id); }
${B} .lw-report-values button, ${B} .lw-report-values span { display: block; padding: 3px 6px; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; text-align: left; overflow-wrap: anywhere; }
${B} .lw-report-values button { cursor: pointer; }
${B} .lw-report-values button:hover { background: var(--lw-surface-3); }
${B} .lw-report-values button:focus-visible { outline: 2px solid var(--lw-accent); outline-offset: -2px; }
${B} .lw-report-values b { font-weight: 650; }
${B} .lw-report-values i { font-style: normal; opacity: .75; }
${B} .lw-item-id strong { font-weight: 600; }
${B} .lw-item-msg { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; align-items: center; justify-content: safe center; gap: 6px; padding: 12px 16px; text-align: center; }
${B} .lw-item-msg > div { max-width: 520px; }
${B} .lw-item-msg > .lw-icon { flex: none; color: var(--lw-i-warning); }
${B} .lw-item-msg > .lw-scan { flex: none; width: 200px; margin-bottom: 6px; }
${B} .lw-item-msg-name { color: var(--lw-i-text); font: 650 16px/20px var(--lw-font-ui); }
${B} .lw-item-msg .lw-btn { flex: none; margin-top: 6px; border-radius: 99px; }
@media (max-height: 899px) {
  ${B}:has([data-cy='viewport-grid'] > :nth-child(2)) .lw-item-msg > .lw-icon { display: none; }
}
${B} .lw-volume-notice { position: absolute; display: flex; align-items: flex-end; padding: 2px calc(2px + var(--lw-rail)) 48px 2px; }
${B} .lw-volume-notice > div { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 14px; width: 100%; padding: 5px 10px; background: var(--lw-i-tag); color: var(--lw-i-text); font: 500 12.5px/17px var(--lw-font-ui); text-align: center; }
${B} .lw-volume-notice > [role='alert'] { color: var(--lw-i-warning); box-shadow: inset 0 1px 0 var(--lw-i-warning), inset 0 -1px 0 var(--lw-i-warning); font-weight: 600; }
${B} .lw-item-body { flex: 1; min-height: 0; display: flex; flex-direction: column; }
${B} .lw-item-bar, ${B} .lw-item-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 6px 10px; }
${B} .lw-item-foot--ecg { max-height: 40%; overflow: auto; flex-shrink: 0; }
${B} .lw-ecg-warning { color: var(--lw-warning); }
${B} .lw-ecg-hidden { display: flex; flex-shrink: 0; gap: 1px; background: #000; }
${B} .lw-ecg-hidden button { flex: 1; min-height: 28px; padding: 4px 10px; border: 0; background: var(--lw-chip); color: var(--lw-chip-ink); font: 600 13px/18px var(--lw-font-ui); text-align: left; cursor: pointer; }
${B} .lw-ecg-scroll, ${B} .lw-pdf-scroll { flex: 1; min-height: 0; overflow: auto; scrollbar-gutter: stable; }
${B} .lw-ecg-scroll:focus-visible, ${B} .lw-pdf-scroll:focus-visible { outline: 2px solid var(--lw-i-accent); outline-offset: -2px; }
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
`;
