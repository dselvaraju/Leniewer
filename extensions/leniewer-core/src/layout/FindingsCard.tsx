import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { keyImageStore } from '../keyImages/keyImageStore';
import { keyImageSync } from '../keyImages/keyImageSync';
import { useOpenStudies } from '../overlays/useStudyRelation';
import { reportStore } from '../report/reportStore';
import { useReportStudy } from '../report/ReportPanel';
import { Icon, Tip } from '../ui';
import { day } from '../ui/dates';
import { RELATION_LABEL } from '../worklist/patientMatch';
import { Finding, useFindings } from './findings';
import { keyOf } from '../toolbar/labels';
import { toggleCard, toggleStrip } from './screen';
import { focusPanes, keepFromImage } from './focus';

function Findings({ servicesManager, commandsManager }) {
  const { measurementService, viewportGridService } = servicesManager.services;
  const findings = useFindings(servicesManager);
  const [selected, setSelected] = useState<string | null>(null);

  const groups = useMemo(() => {
    const byStudy = new Map<string, Finding[]>();
    for (const f of findings) byStudy.set(f.studyUid, [...(byStudy.get(f.studyUid) ?? []), f]);
    return [...byStudy.entries()];
  }, [findings]);

  const jump = (uid: string) => {
    setSelected(uid);
    const viewportId = viewportGridService.getActiveViewportId();
    try {
      commandsManager.run('jumpToMeasurement', { uid, viewportId, measurementUID: uid });
    } catch {
      measurementService.jumpToMeasurement(viewportId, uid);
    }
  };

  if (!findings.length) {
    return (
      <p className="lw-card-empty" data-cy="lw-findings-empty">
        No findings yet. Measure or annotate on any image and it is listed here, with its value and image number.
      </p>
    );
  }

  return (
    <div data-cy="lw-findings">
      {groups.map(([study, list]) => {
        const { relation, studyDate } = list[0];
        return (
          <section key={study}>
            <h3 data-relation={relation} data-cy={relation === 'current' ? undefined : 'lw-finding-relation'}>
              {[RELATION_LABEL[relation], day(studyDate)].filter(Boolean).join(', ')}
            </h3>
            {list.map(f => {
              const name = f.label || f.tool;
              const where = [f.label && f.tool, f.image && `${f.label ? 'image' : 'Image'} ${f.image}`].filter(Boolean).join(', ');
              return (
                <div key={f.uid} className="lw-finding" data-selected={selected === f.uid} data-hidden={!f.visible} data-cy="lw-finding">
                  <button type="button" className="lw-finding-main" onClick={() => jump(f.uid)} title={f.seriesName} aria-label={`Go to ${[name, where, f.values.join(', '), f.seriesName].filter(Boolean).join(', ')}`}>
                    <span className="lw-finding-text">
                      <span className="lw-finding-label">{name}</span>
                      {where && <span className="lw-finding-where">{where}</span>}
                    </span>
                    <span className="lw-finding-value">{f.values.join(' · ')}</span>
                  </button>
                  <span className="lw-finding-acts">
                    <Tip content={f.visible ? 'Hide on image' : 'Show on image'}>
                      <button
                        type="button"
                        className="lw-btn lw-btn--icon lw-finding-act"
                        aria-label={f.visible ? 'Hide finding' : 'Show finding'}
                        onClick={() => measurementService.toggleVisibilityMeasurement(f.uid, !f.visible)}
                      >
                        <Icon name={f.visible ? 'eye' : 'eye-off'} size={16} />
                      </button>
                    </Tip>
                    <Tip content="Delete">
                      <button type="button" className="lw-btn lw-btn--icon lw-finding-act" aria-label="Delete finding" data-cy="lw-finding-delete" onClick={() => measurementService.remove(f.uid)}>
                        <Icon name="trash" size={16} />
                      </button>
                    </Tip>
                  </span>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

/** Panels from Leniewer extensions only; the engine's are not shown. */
function useLeniewerPanels(servicesManager) {
  const { panelService } = servicesManager.services;
  const read = useCallback(
    () => (panelService.getPanels('right') ?? []).filter(p => typeof p?.id === 'string' && p.id.startsWith('@leniewer/')),
    [panelService]
  );
  const [panels, setPanels] = useState(read);
  useEffect(() => {
    const { unsubscribe } = panelService.subscribe(panelService.EVENTS.PANELS_CHANGED, () => setPanels(read()));
    return unsubscribe;
  }, [panelService, read]);
  return panels;
}

/** Key images or report text that the archive does not have yet. */
function useUnsaved(servicesManager): string {
  const { displaySetService } = servicesManager.services;
  useOpenStudies(displaySetService);
  useSyncExternalStore(keyImageStore.subscribe, keyImageStore.getVersion);
  useSyncExternalStore(keyImageSync.subscribe, keyImageSync.getVersion);
  useSyncExternalStore(reportStore.subscribe, reportStore.getVersion);
  const reportStudy = useReportStudy();
  const studies = new Set<string>(displaySetService.getActiveDisplaySets().map(d => d.StudyInstanceUID));
  const keys = [...studies].some(uid => keyImageSync.state(uid) === 'unsaved');
  const report = !!reportStudy && ['draft', 'changed'].includes(reportStore.status(reportStudy));
  const what = [keys && 'key images', report && 'report'].filter(Boolean).join(' and ');
  return what && `Not saved to the archive: ${what}`;
}

/** The card was opened with the keyboard from its button, which then goes: the keyboard moves into the card. */
let fromPill = false;

/** Opens the card, and says how many findings there are and whether something is unsaved. */
export function FindingsPill({ servicesManager, hint, onOpen }: { servicesManager: any; hint: string; onOpen: () => void }) {
  const count = useFindings(servicesManager).length;
  const unsaved = useUnsaved(servicesManager);
  return (
    <Tip side="top" content={<span className="lw-tip-line">{unsaved || 'Findings, key images and report'}{hint && <kbd className="lw-kbd">{hint}</kbd>}</span>}>
      <button
        type="button"
        className="lw-pill"
        data-cy="lw-findings-pill"
        data-region="pill"
        aria-label={`Findings, ${count}${unsaved && `. ${unsaved}`}`}
        onMouseDown={e => e.preventDefault()}
        onClick={e => {
          fromPill = !e.detail;
          onOpen();
        }}
      >
        <Icon name={unsaved ? 'warning' : 'findings'} size={18} data-unsaved={!!unsaved} />
        <span>Findings</span>
        <i>{count}</i>
      </button>
    </Tip>
  );
}

/** In a small window: the series and the card open from the dock, one at a time, beside the images. */
export function PanelButtons({ servicesManager, hotkeysManager, drawer }: { servicesManager: any; hotkeysManager: any; drawer: 'strip' | 'card' | null }) {
  const count = useFindings(servicesManager).length;
  const unsaved = useUnsaved(servicesManager);
  const button = (id: string, open: boolean, label: string, title: string, icon: string, key: string, onClick: () => void) => (
    <Tip side="top" content={<span className="lw-tip-line">{title}{key && <kbd className="lw-kbd">{key}</kbd>}</span>}>
      <button type="button" className="lw-dock-btn" data-dock={id} tabIndex={-1} data-cy={`lw-dock-${id}`} data-active={open} aria-pressed={open} aria-label={title} onClick={onClick}>
        <Icon name={icon} size={19} data-unsaved={id === 'findings' && !!unsaved} />
        <span className="lw-dock-name">{label}</span>
        {id === 'findings' && count > 0 && <i>{count}</i>}
      </button>
    </Tip>
  );
  return (
    <>
      {button('series', drawer === 'strip', 'Series', 'Series', 'panel-left', keyOf(hotkeysManager, 'leniewer.strip'), toggleStrip)}
      {button('findings', drawer === 'card', 'Findings', `Findings, ${count}${unsaved && `. ${unsaved}`}`, unsaved ? 'warning' : 'findings', keyOf(hotkeysManager, 'leniewer.card'), toggleCard)}
      <span className="lw-dock-line" />
    </>
  );
}

/** Findings, key images and report: beside the images, never over them. */
export function FindingsCard({ servicesManager, commandsManager, extensionManager, hotkeysManager, tab, setTab, onClose }) {
  const panels = useLeniewerPanels(servicesManager);
  const PanelContent = panels.find(p => p.id === tab)?.content;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (fromPill) ref.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true]')?.focus({ preventScroll: true });
    fromPill = false;
  }, []);
  // Closed while the keyboard was in it: before it goes, or nothing would have the focus.
  useLayoutEffect(() => {
    const card = ref.current;
    return () => void (card?.contains(document.activeElement) && window.setTimeout(focusPanes));
  }, []);
  const tabs = [{ id: 'findings', label: 'Findings', cy: 'lw-tab-findings' }, ...panels.map(p => ({ id: p.id, label: p.label || p.iconLabel || p.name, cy: `${String(p.id).split('.').pop()}-btn` }))];
  const open = PanelContent ? tab : 'findings';
  const keep = keepFromImage(hotkeysManager);

  return (
    <aside
      ref={ref}
      className="lw-card"
      data-cy="lw-inspector"
      data-region="card"
      aria-label="Findings, key images and report"
      // A press with the mouse leaves the keyboard with the image, except in a text field.
      onMouseDown={e => !(e.target as HTMLElement).closest('textarea, input') && e.preventDefault()}
      onKeyPress={keep}
      onKeyDown={e => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          e.stopPropagation();
          onClose();
        } else keep(e);
      }}
    >
      <div
        className="lw-card-tabs"
        role="tablist"
        onKeyDown={e => {
          const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!step) return;
          e.preventDefault();
          const next = tabs[(tabs.findIndex(t => t.id === open) + step + tabs.length) % tabs.length];
          setTab(next.id);
          ref.current?.querySelector<HTMLElement>(`[data-cy="${next.cy}"]`)?.focus();
        }}
      >
        {tabs.map(t => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === open} tabIndex={t.id === open ? 0 : -1} onClick={() => setTab(t.id)} data-cy={t.cy}>
            {t.label}
          </button>
        ))}
        <Tip content="Close">
          <button type="button" className="lw-card-close" onClick={onClose} aria-label="Close" data-cy="lw-inspector-close">
            <Icon name="close" size={18} />
          </button>
        </Tip>
      </div>
      <div className="lw-card-body" role="tabpanel">
        {PanelContent ? (
          <PanelContent servicesManager={servicesManager} commandsManager={commandsManager} extensionManager={extensionManager} />
        ) : (
          <Findings servicesManager={servicesManager} commandsManager={commandsManager} />
        )}
      </div>
    </aside>
  );
}
