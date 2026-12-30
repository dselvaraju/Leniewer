/** The worklist: docs/features/worklist.md, "Layout" and "Row". */
const B = 'body.leniewer';

export const worklistCss = `
${B} .lw-wl { position: relative; display: grid; gap: 0 20px; grid-template: 'list prev' minmax(0, 1fr) 'foot foot' minmax(32px, auto) / minmax(0, 1fr) clamp(400px, 38vw, 960px); height: 100vh; height: 100dvh; padding: 16px 16px 0; background: var(--lw-surface-1); color: var(--lw-text-high); font: 500 14px/20px var(--lw-font-ui); font-variant-numeric: tabular-nums; }
${B} .lw-wl * { min-width: 0; }
${B} .lw-wl-list { grid-area: list; display: flex; flex-direction: column; min-height: 0; overflow-anchor: none; }
${B} .lw-wl-id { font-family: var(--lw-font-id); letter-spacing: .01em; }
${B} .lw-wl-dim, ${B} .lw-wl [data-blank='true'] { color: var(--lw-text-mid); }
${B} .lw-wl-hit { background: none; color: inherit; text-decoration: underline; text-decoration-color: var(--lw-accent); text-decoration-thickness: 2px; text-underline-offset: 3px; }
${B} .lw-wl .lw-link { padding: 2px 0; border: 0; background: none; color: var(--lw-accent); font: 650 14px/20px var(--lw-font-ui); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

${B} .lw-wl-bar { display: flex; align-items: center; gap: 12px; height: 44px; flex: none; }
${B} .lw-wl-search { flex: 1; display: flex; align-items: center; gap: 10px; max-width: 440px; height: 44px; margin-left: 14px; padding: 0 12px 0 16px; border-radius: 99px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-control); color: var(--lw-text-mid); }
${B} .lw-wl-search:focus-within { box-shadow: inset 0 0 0 2px var(--lw-accent); }
${B} .lw-wl-search input { flex: 1; height: 100%; padding: 0; border: 0; outline: none; background: transparent; color: var(--lw-text-high); font: 500 14px/20px var(--lw-font-ui); text-overflow: ellipsis; }
${B} .lw-wl-acts { display: flex; align-items: center; gap: 2px; margin-left: auto; flex: none; }
${B} .lw-wl-acts .lw-btn { height: 40px; min-width: 40px; border-radius: 12px; color: var(--lw-text-high); }

${B} .lw-wl-head { display: flex; align-items: flex-end; gap: 16px; margin: 20px 0 10px; }
${B} .lw-wl-head h1 { margin: 0; font: 700 34px/40px var(--lw-font-ui); letter-spacing: -.02em; }
${B} .lw-wl-total { display: block; }
${B} .lw-wl-head small { display: block; margin-top: 2px; font: 500 15px/22px var(--lw-font-ui); letter-spacing: 0; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${B} .lw-wl-head small b { color: var(--lw-text-high); font-weight: 650; }
${B} .lw-wl-head small[data-warn='true'] { color: var(--lw-warning); }
${B} .lw-wl-head small .lw-icon { display: inline-block; margin-right: 6px; vertical-align: -3px; }
${B} .lw-wl-head-end { display: flex; align-items: center; gap: 8px; margin-left: auto; flex: none; }
${B} .lw-wl-scan { height: 2px; margin-bottom: 6px; flex: none; }
${B} .lw-seg { display: flex; height: 34px; overflow: hidden; border-radius: 99px; box-shadow: inset 0 0 0 1px var(--lw-control); }
${B} .lw-seg button { display: grid; place-items: center; width: 42px; border: 0; background: none; color: var(--lw-text-mid); cursor: pointer; }
${B} .lw-seg button:hover { color: var(--lw-text-high); }
${B} .lw-seg button[aria-pressed='true'] { background: var(--lw-text-high); color: var(--lw-surface-1); }
${B} .lw-seg button:focus-visible { outline-offset: -4px; }

${B} .lw-wpill { display: inline-flex; align-items: center; gap: 7px; flex: none; height: 34px; padding: 0 14px; border: 0; border-radius: 99px; background: none; color: var(--lw-text-mid); font: 600 13.5px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${B} .lw-wpill:hover:not(:disabled) { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-wpill:disabled { opacity: .5; cursor: not-allowed; }
${B} .lw-wpill[aria-pressed='true'] { background: var(--lw-text-high); color: var(--lw-surface-1); }
${B} .lw-wpill-pair { display: inline-flex; align-items: center; flex: none; }
${B} .lw-wpill-name { max-width: 24ch; overflow: hidden; text-overflow: ellipsis; }
${B} .lw-wl-lists { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin-left: -2px; flex: none; }
${B} .lw-wl-undo { display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 8px; color: var(--lw-text-mid); }
${B} .lw-wl-filters { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; margin: 8px 0 10px; flex: none; }
${B} .lw-wl-filters > div { display: flex; align-items: center; gap: 2px; }
${B} .lw-filter { display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 9px; border: 0; border-radius: 99px; background: none; color: var(--lw-text-mid); font: 600 13px/18px var(--lw-font-ui); white-space: nowrap; cursor: pointer; transition: background var(--lw-motion), color var(--lw-motion); }
${B} .lw-filter:hover { color: var(--lw-text-high); background: var(--lw-surface-2); }
${B} .lw-filter[aria-pressed='true'] { color: var(--lw-text-high); background: var(--lw-surface-3); }
${B} .lw-wl-menus { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 12px; flex: none; }
${B} .lw-wl-menus .lw-wpill { max-width: 100%; box-shadow: inset 0 0 0 1px var(--lw-control); color: var(--lw-text-high); }
${B} .lw-wl-menus .lw-wpill > span { overflow: hidden; text-overflow: ellipsis; }
${B} .lw-wl-long-menu { max-height: min(560px, calc(100vh - 60px)); overflow-y: auto; }
${B} .lw-wl-dates { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
${B} .lw-wl-dates label { font: 600 13px/18px var(--lw-font-ui); color: var(--lw-text-mid); }
${B} .lw-wl-dates input { margin-top: 6px; }

${B} .lw-wl-rows { flex: 1; min-height: 0; overflow: auto; overflow-anchor: none; margin: 0 -6px 0 -4px; padding: 4px 6px 8px 4px; outline: none; }
${B} .lw-wl-rows:focus-visible [aria-selected='true'] { outline: 2px solid var(--lw-text-high); outline-offset: 2px; }
${B} .lw-wl-rows[aria-busy='true'] :is(.lw-scard, tbody), ${B} .lw-pv-scroll[aria-busy='true'], ${B} .lw-wl-fold[aria-busy='true'] > :first-child { opacity: .4; }
${B} .lw-scard { display: grid; grid-template-columns: 64px minmax(0, 1.08fr) minmax(0, 1.12fr) 132px; align-items: center; gap: 0 16px; min-height: 80px; padding: 8px 16px 8px 8px; border-radius: 16px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); cursor: pointer; }
${B} .lw-scard + .lw-scard { margin-top: 6px; }
${B} .lw-scard:hover { background: var(--lw-surface-3); }
${B} .lw-scard[aria-selected='true'] { background: var(--lw-accent-soft); box-shadow: 0 0 0 2px var(--lw-accent); }
${B} .lw-wl-patient { overflow-wrap: anywhere; }
${B} .lw-scard .lw-wl-patient { display: flex; gap: 8px; font: 700 16px/20px var(--lw-font-ui); }
${B} .lw-scard[data-opened='true'] .lw-wl-patient { font-weight: 550; }
${B} .lw-wl-dot { display: block; width: 9px; height: 9px; border-radius: 50%; background: var(--lw-accent); flex: none; }
${B} .lw-scard .lw-wl-dot { margin-top: 6px; }
${B} .lw-scard-line, ${B} .lw-scard-end { font-size: 13px; line-height: 18px; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${B} .lw-scard-line b, ${B} .lw-scard-end b { color: var(--lw-text-high); font-weight: 600; }
${B} .lw-scard-desc { font: 600 14.5px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${B} .lw-scard-end { text-align: right; }
${B} .lw-scard-seen { display: flex; align-items: center; justify-content: flex-end; gap: 4px; }
${B} .lw-scard-more { display: none; }
${B} .lw-wl-mods { display: inline-flex; flex-wrap: wrap; gap: 3px 4px; vertical-align: middle; }
${B} .lw-wl-mod { padding: 0 6px; border-radius: 5px; background: var(--lw-surface-3); font: 600 12px/18px var(--lw-font-id); color: var(--lw-text-high); white-space: nowrap; }
${B} [aria-selected='true'] .lw-wl-mod, ${B} .lw-scard:hover .lw-wl-mod { background: var(--lw-surface-1); }
${B} .lw-wl-more { font: 600 12px/18px var(--lw-font-id); color: var(--lw-text-mid); }
${B} [data-wide='true'] .lw-scard { grid-template-columns: 64px minmax(0, 1.05fr) minmax(0, 1.1fr) minmax(0, .6fr) 132px; }
${B} [data-wide='true'] .lw-scard-more { display: block; }
${B} [data-wide='true'] .lw-scard-acc { display: none; }
${B} [data-narrow='true'] .lw-scard { grid-template-columns: 64px minmax(0, 1.15fr) minmax(0, 1fr) 128px; gap: 0 14px; }
${B} [data-narrow='true'] :is(.lw-wl-wide) { display: none; }

${B} .lw-thumb { position: relative; display: grid; place-content: center; justify-items: center; gap: 3px; width: 64px; height: 64px; overflow: hidden; border-radius: 9px; background: #000; color: var(--lw-i-mid); font: 600 12px/14px var(--lw-font-ui); text-align: center; }
${B} .lw-thumb img { width: 64px; height: 64px; object-fit: contain; animation: lw-fade var(--lw-motion); }
${B} .lw-thumb[data-kind='none'] { background: var(--lw-surface-3); color: var(--lw-text-high); }
${B} .lw-thumb[data-kind='failed'] { box-shadow: inset 0 0 0 1px var(--lw-i-warning); color: var(--lw-i-warning); font: 500 11px/13px var(--lw-font-ui); }
${B} .lw-thumb-letters { font: 600 13px/16px var(--lw-font-id); }
${B} .lw-thumb .lw-scan { position: absolute; left: 0; right: 0; bottom: 8px; }

${B} .lw-wl[data-view='compact'] { grid-template-columns: minmax(0, 1fr) 340px; }
${B} .lw-wl[data-view='compact'] .lw-wl-rows { margin: 0; padding: 0; border-radius: 16px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); }
${B} .lw-wl-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 13px; line-height: 17px; }
${B} .lw-wl-table th { position: sticky; top: 0; z-index: 1; padding: 9px 8px; background: var(--lw-surface-2); box-shadow: inset 0 -1px 0 var(--lw-line); color: var(--lw-text-mid); font: 600 12px/16px var(--lw-font-ui); text-align: left; }
${B} .lw-wl-table td { height: 36px; padding: 6px 8px; border-top: 1px solid var(--lw-line); vertical-align: top; overflow-wrap: anywhere; }
${B} .lw-wl-table .lw-wl-dot { margin-top: 4px; }
${B} .lw-wl-table tbody tr { cursor: pointer; }
${B} .lw-wl-table tbody tr:hover { background: var(--lw-surface-3); }
${B} .lw-wl-table tbody tr[aria-selected='true'] { background: var(--lw-accent-soft); outline: 2px solid var(--lw-accent); outline-offset: -2px; }
${B} .lw-wl-table tr[data-opened='false'] .lw-wl-patient { font-weight: 700; }
${B} .lw-wl-sort { display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
${B} .lw-wl-sort:hover, ${B} th[aria-sort] .lw-wl-sort { color: var(--lw-text-high); }
${B} .lw-col-dot { width: 28px; }
${B} .lw-col-patient { width: 16%; }
${B} .lw-col-id { width: 98px; }
${B} .lw-col-born { width: 106px; }
${B} .lw-col-date { width: 106px; }
${B} .lw-col-mod { width: 82px; }
${B} .lw-col-ref { width: 86px; }
${B} .lw-col-num { width: 58px; text-align: right !important; }

${B} .lw-wl-preview { grid-area: prev; position: relative; display: flex; flex-direction: column; min-height: 0; margin-bottom: 2px; overflow: hidden; border-radius: 18px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); }
${B} .lw-pv-scroll { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: auto; }
${B} .lw-pv-picture { flex: none; display: flex; flex-direction: column; height: 46vh; min-height: 200px; background: #000; color: var(--lw-i-mid); }
${B} .lw-pv-cap { display: flex; align-items: center; gap: 8px; flex: none; min-height: 34px; padding: 4px 16px; font: 500 12.5px/16px var(--lw-font-ui); }
${B} .lw-pv-cap b { color: var(--lw-i-text); font-weight: 650; }
${B} .lw-pv-cap > span:first-of-type { flex: none; }
${B} .lw-pv-series { margin-left: auto; text-align: right; overflow-wrap: anywhere; }
${B} .lw-pv-picture img { flex: 1; min-height: 0; width: 100%; padding-bottom: 10px; object-fit: contain; animation: lw-fade var(--lw-motion); }
${B} .lw-pv-say { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 0 24px 24px; text-align: center; }
${B} .lw-pv-say strong { color: var(--lw-i-text); font: 650 16px/22px var(--lw-font-ui); }
${B} .lw-pv-say .lw-scan { width: 160px; }
${B} .lw-pv-who { flex: none; padding: 16px 20px 12px; user-select: text; }
${B} .lw-wl-preview-name { margin: 0 0 3px; font: 700 25px/30px var(--lw-font-ui); letter-spacing: -.015em; overflow-wrap: anywhere; }
${B} .lw-pv-line { font-size: 14px; line-height: 20px; color: var(--lw-text-mid); overflow-wrap: anywhere; }
${B} .lw-pv-line b { color: var(--lw-text-high); font-weight: 600; }
${B} .lw-pv-ids { display: flex; flex-wrap: wrap; gap: 0 14px; }
${B} .lw-pv-study { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 8px 0 2px; font: 600 14.5px/19px var(--lw-font-ui); overflow-wrap: anywhere; }
${B} .lw-pv-more { padding: 2px 20px 14px; border-top: 1px solid var(--lw-line); }
${B} .lw-pv-more h3 { margin: 12px 0 7px; font: 650 13px/18px var(--lw-font-ui); }
${B} .lw-pv-more h3 span { color: var(--lw-text-mid); font-weight: 500; }
${B} .lw-pv-note { color: var(--lw-text-mid); }
${B} .lw-pv-nothing { margin: auto; padding: 32px; text-align: center; }
${B} .lw-pv-films { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)); gap: 8px; }
${B} .lw-pv-film { display: grid; grid-template-columns: 48px minmax(0, 1fr); align-items: center; gap: 9px; padding: 5px; border: 0; border-radius: 11px; background: var(--lw-surface-1); color: var(--lw-text-high); font: 600 12.5px/16px var(--lw-font-ui); text-align: left; overflow-wrap: anywhere; cursor: pointer; }
${B} .lw-pv-film:hover { background: var(--lw-surface-3); }
${B} .lw-pv-film[aria-pressed='true'] { box-shadow: 0 0 0 2px var(--lw-control); }
${B} .lw-pv-film small { display: block; font: 500 12px/16px var(--lw-font-id); color: var(--lw-text-mid); }
${B} .lw-pv-film :is(.lw-thumb, img) { width: 48px; height: 48px; border-radius: 7px; }
${B} .lw-pv-film .lw-thumb[data-kind='failed'] span { display: none; }
${B} .lw-wl-priors { margin: 0; padding: 0; list-style: none; }
${B} .lw-wl-priors label { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; align-items: start; gap: 2px 10px; margin-bottom: 6px; padding: 8px 10px; border-radius: 11px; background: var(--lw-surface-1); cursor: pointer; }
${B} .lw-wl-priors label:hover { background: var(--lw-surface-3); }
${B} .lw-wl-priors input { appearance: none; display: grid; place-content: center; width: 18px; height: 18px; margin: 1px 0 0; border: 1.5px solid var(--lw-control); border-radius: 5px; background: none; cursor: pointer; }
${B} .lw-wl-priors input:checked { border-color: var(--lw-accent); background: var(--lw-accent); }
${B} .lw-wl-priors input:checked::after { content: ''; width: 9px; height: 5px; margin-top: -3px; border: solid var(--lw-accent-ink); border-width: 0 0 2px 2px; transform: rotate(-45deg); }
${B} .lw-wl-prior-study { overflow-wrap: anywhere; }
${B} .lw-wl-prior-study b { font-weight: 600; }
${B} .lw-wl-priors .lw-rel { display: inline-flex; align-items: center; gap: 5px; font: 650 13px/20px var(--lw-font-ui); }
${B} .lw-wl-priors .lw-match-note { grid-column: 2 / -1; padding: 0; font-size: 12.5px; line-height: 17px; }
${B} .lw-pv-go { display: flex; align-items: center; gap: 14px; flex: none; padding: 12px 20px 14px; border-top: 1px solid var(--lw-line); }
${B} .lw-pv-hint { font-size: 13px; line-height: 17px; color: var(--lw-text-mid); }
${B} .lw-pv-open { display: inline-flex; align-items: center; justify-content: center; gap: 10px; flex: none; min-height: 46px; max-width: 100%; padding: 6px 20px; border: 0; border-radius: 99px; background: var(--lw-accent); color: var(--lw-accent-ink); font: 700 15px/20px var(--lw-font-ui); text-align: left; cursor: pointer; }
${B} .lw-pv-open:hover:not(:disabled) { background: color-mix(in srgb, var(--lw-accent) 88%, white); }
${B} .lw-pv-open:disabled { opacity: .55; cursor: default; }
${B} .lw-wl[data-view='compact'] .lw-pv-go { flex-wrap: wrap; }
${B} .lw-wl[data-view='compact'] .lw-pv-picture { height: 34vh; }
${B} .lw-wl[data-view='compact'] .lw-wl-priors label { grid-template-columns: 18px minmax(0, 1fr); }
${B} .lw-wl[data-view='compact'] .lw-wl-priors .lw-rel { grid-column: 2; }
${B} .lw-pv-close { position: absolute; top: 1px; right: 4px; z-index: 2; color: var(--lw-i-text); }
${B} .lw-wl-preview[data-over='true'] { position: absolute; top: 16px; right: 16px; bottom: 34px; z-index: 5; width: 400px; box-shadow: inset 0 0 0 1px var(--lw-line), 0 14px 48px rgb(0 0 0 / .55); }
${B} .lw-wl-preview[data-over='true'] .lw-pv-cap { padding-right: 44px; }
${B} .lw-wl-fold { display: flex; align-items: center; gap: 12px; flex: none; min-height: 64px; margin-top: 8px; padding: 8px 10px 8px 16px; border-radius: 16px; background: var(--lw-surface-2); box-shadow: inset 0 0 0 1px var(--lw-line); }
${B} .lw-wl-fold > :first-child { flex: 1; display: flex; flex-direction: column; overflow-wrap: anywhere; }
${B} .lw-wl-fold > :first-child span { font-size: 13px; line-height: 18px; color: var(--lw-text-mid); }

${B} .lw-wl-foot { grid-area: foot; display: flex; align-items: center; gap: 18px; font-size: 12.5px; color: var(--lw-text-mid); white-space: nowrap; }
${B} .lw-wl-reg { flex: none; color: var(--lw-warning); font-weight: 650; }
${B} .lw-wl-source { overflow: hidden; text-overflow: ellipsis; }
${B} .lw-wl-keys { margin-left: auto; flex: none; }
${B} .lw-wl-keys .lw-kbd { margin: 0 3px 0 8px; border-color: var(--lw-control); }
${B} .lw-wl-point { position: fixed; width: 1px; height: 1px; pointer-events: none; }

${B} .lw-local-status { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; color: var(--lw-text-mid); flex: none; }
${B} .lw-local-status .lw-scan { width: 120px; }
${B} .lw-local-status--error { color: var(--lw-warning); }
${B} .lw-drop { position: fixed; inset: 16px 16px 40px; z-index: 901; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border: 2px dashed var(--lw-accent); border-radius: 18px; background: color-mix(in srgb, var(--lw-surface-1) 92%, transparent); color: var(--lw-text-mid); text-align: center; pointer-events: none; }
${B} .lw-drop .lw-icon, ${B} .lw-wl-first .lw-icon { color: var(--lw-accent); }
${B} :is(.lw-drop, .lw-wl-first) strong { color: var(--lw-text-high); font: 700 20px/26px var(--lw-font-ui); }
${B} .lw-wl-first { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; flex: 0 1 420px; padding: 24px; border: 2px dashed var(--lw-control); border-radius: 18px; color: var(--lw-text-mid); text-align: center; }
${B} .lw-wl-first > div { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px; }
${B} .lw-wl :is([hidden]) { display: none; }
@media (hover: none) { ${B} .lw-wl-no-touch { display: none; } }
@media (max-width: 1339px) { ${B} .lw-wl[data-view='compact'] { grid-template: 'list' minmax(0, 1fr) 'foot' 32px / minmax(0, 1fr); } }
/* Little height, as at 200% zoom: the head scrolls away */
@media (max-height: 599px) { ${B} .lw-wl-list { overflow: auto; margin: 0 -6px; padding: 0 6px; } ${B} .lw-wl-rows { flex: none; height: calc(100dvh - 56px); } ${B} .lw-wl-head { margin: 10px 0 6px; } }
@media (max-height: 799px) { ${B} .lw-pv-picture { height: 34vh; } }

/* The list alone; the preview is a page of its own */
${B} .lw-wl[data-paged='true'] { grid-template: 'list' minmax(0, 1fr) 'foot' minmax(36px, auto) / minmax(0, 1fr); }
${B} .lw-wl[data-paged='true'] .lw-wl-preview { grid-area: list; z-index: 1; margin: -8px -8px 0; }
${B} .lw-wl[data-paged='true'] .lw-wl-list[hidden] { display: flex; visibility: hidden; }
${B} .lw-wl[data-paged='true'] .lw-pv-picture { height: 38vh; }
${B} .lw-wl[data-paged='true'] .lw-pv-hint:has(kbd) { display: none; }
${B} .lw-wl[data-paged='true'] .lw-pv-go { flex-wrap: wrap; }
${B} .lw-wl[data-paged='true'] .lw-pv-open { flex: 1; min-height: 50px; }
${B} .lw-wl[data-paged='true'] :is(.lw-wl-keys, .lw-wl-search kbd) { display: none; }
${B} .lw-wl[data-paged='true'] :is(.lw-wl-acts .lw-btn, .lw-wl-menus .lw-wpill, .lw-wl-head-end .lw-wpill) { height: 44px; min-width: 44px; justify-content: center; }
${B} .lw-pv-back { display: flex; align-items: center; gap: 6px; flex: none; height: 44px; padding: 0 14px; border: 0; background: none; color: var(--lw-text-high); font: 600 15px/20px var(--lw-font-ui); cursor: pointer; }
@media (max-width: 599px) {
  ${B} .lw-wl { padding: 12px 12px 0; }
  ${B} .lw-wl-bar { flex-wrap: wrap; height: auto; }
  ${B} .lw-wl-search { order: 3; flex: 1 0 100%; max-width: none; height: 48px; margin: 0; }
  ${B} .lw-wl-search input { font-size: 16px; }
  ${B} .lw-wl-head { margin: 16px 0 8px; }
  ${B} .lw-wl-head h1 { font-size: 30px; line-height: 36px; }
  ${B} .lw-wl-menus { gap: 6px; }
  ${B} .lw-wl-menus .lw-wpill { gap: 4px; padding: 0 10px; font-size: 13px; }
  ${B} [data-narrow='true'] .lw-scard { grid-template-columns: 64px minmax(0, 1fr); align-items: start; padding: 11px; }
  ${B} .lw-scard > .lw-thumb { grid-row: 1 / span 3; }
  ${B} .lw-scard > :not(.lw-thumb) { grid-column: 2; }
  ${B} .lw-scard-study { margin-top: 6px; }
  ${B} .lw-scard-end { display: flex; flex-wrap: wrap; gap: 0 10px; margin-top: 3px; text-align: left; white-space: normal; }
  ${B} :is(.lw-scard-acc, .lw-scard-count) { display: none; }
  ${B} .lw-wl-priors label { grid-template-columns: 20px minmax(0, 1fr); }
  ${B} .lw-wl-priors .lw-rel { grid-column: 2; }
  ${B} .lw-pv-films { grid-template-columns: 1fr 1fr; }
  ${B} .lw-wl-foot { justify-content: center; padding: 5px 0; line-height: 17px; }
  ${B} .lw-wl-reg { flex: 0 1 auto; white-space: normal; text-align: center; }
  ${B} .lw-wl-source { display: none; }
}
`;
