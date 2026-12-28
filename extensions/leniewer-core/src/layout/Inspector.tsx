import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { matchOf, onStudiesChanged } from '../overlays/useStudyRelation';
import { Icon, Tip } from '../ui';
import { needsCheck, RELATION_LABEL, StudyRelation } from '../worklist/patientMatch';

/**
 * Inspector (Darkroom): the right-hand column. Findings first: every
 * measurement and annotation on the open studies, grouped by series, with its
 * value in mono. Click jumps the active viewport to it; the eye hides it; the
 * bin deletes it. Panels contributed by Leniewer extensions (for example key
 * images) appear as further tabs. Replaces the engine's right panel strip.
 */

type Finding = {
  uid: string;
  label: string;
  tool: string;
  values: string[];
  where: string;
  seriesKey: string;
  seriesName: string;
  relation: StudyRelation;
  visible: boolean;
};

const TOOL_NAMES: Record<string, string> = {
  Length: 'Length',
  Bidirectional: 'Long/short axis',
  Angle: 'Angle',
  CobbAngle: 'Cobb angle',
  EllipticalROI: 'Ellipse',
  RectangleROI: 'Rectangle',
  CircleROI: 'Circle',
  PlanarFreehandROI: 'Freehand',
  Probe: 'Probe',
  ArrowAnnotate: 'Arrow',
  SplineROI: 'Spline',
  LivewireContour: 'Livewire',
  UltrasoundDirectionalTool: 'US direction',
};

function useFindings(servicesManager): Finding[] {
  const { measurementService, displaySetService } = servicesManager.services;
  const read = useCallback((): Finding[] => {
    return (measurementService.getMeasurements?.() ?? []).map(m => {
      const ds = m.displaySetInstanceUID ? displaySetService.getDisplaySetByUID(m.displaySetInstanceUID) : null;
      const primaryText: string[] = (m.displayText?.primary ?? []).filter(Boolean);
      const secondary: string[] = (m.displayText?.secondary ?? []).filter(Boolean);
      const seriesName = [ds?.Modality ?? m.modality, ds?.SeriesDescription].filter(Boolean).join(' ') || 'Series';
      return {
        uid: m.uid,
        label: m.label || '',
        tool: TOOL_NAMES[m.toolName] ?? m.toolName ?? 'Annotation',
        values: primaryText,
        where: secondary.join(' · '),
        seriesKey: m.displaySetInstanceUID ?? m.referenceSeriesUID ?? 'unknown',
        seriesName,
        relation: m.referenceStudyUID ? matchOf(displaySetService, m.referenceStudyUID).relation : 'current',
        visible: m.isVisible !== false,
      };
    });
  }, [measurementService, displaySetService]);

  const [list, setList] = useState<Finding[]>(read);
  useEffect(() => {
    const update = () => setList(read());
    const E = measurementService.EVENTS;
    const subs = [E.MEASUREMENT_ADDED, E.RAW_MEASUREMENT_ADDED, E.MEASUREMENT_UPDATED, E.MEASUREMENT_REMOVED, E.MEASUREMENTS_CLEARED]
      .filter(Boolean)
      .map(ev => measurementService.subscribe(ev, update));
    const stopStudies = onStudiesChanged(displaySetService, update);
    update();
    return () => {
      stopStudies();
      subs.forEach(s => s.unsubscribe());
    };
  }, [measurementService, displaySetService, read]);
  return list;
}

function Findings({ servicesManager, commandsManager }) {
  const { measurementService, viewportGridService } = servicesManager.services;
  const findings = useFindings(servicesManager);
  const [selected, setSelected] = useState<string | null>(null);

  const groups = useMemo(() => {
    const map = new Map<string, { name: string; relation: StudyRelation; items: Finding[] }>();
    for (const f of findings) {
      const g = map.get(f.seriesKey) ?? { name: f.seriesName, relation: f.relation, items: [] };
      g.items.push(f);
      map.set(f.seriesKey, g);
    }
    return [...map.entries()].sort(([, a], [, b]) => Number(a.relation !== 'current') - Number(b.relation !== 'current'));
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
      <div className="lw-insp-empty" data-cy="lw-findings-empty">
        <Icon name="length" size={24} />
        <p>No findings yet.</p>
        <p className="lw-insp-hint">Measure or annotate on any image and it is listed here, with its value and slice.</p>
      </div>
    );
  }

  return (
    <div className="lw-insp-list" data-cy="lw-findings">
      {groups.map(([key, g]) => (
        <section key={key} className="lw-insp-group" data-prior={g.relation === 'prior'} data-relation={g.relation}>
          <header className="lw-insp-group-head">
            <span className="lw-insp-group-name">{g.name}</span>
            {g.relation !== 'current' && (
              <span className={`lw-chip ${g.relation === 'prior' ? 'lw-chip--prior' : needsCheck(g.relation) ? 'lw-chip--warning' : ''}`} data-cy="lw-finding-relation">{RELATION_LABEL[g.relation]}</span>
            )}
            <span className="lw-mono lw-insp-count">{g.items.length}</span>
          </header>
          {g.items.map((f, i) => (
            <div
              key={f.uid}
              className="lw-finding"
              data-selected={selected === f.uid}
              data-hidden={!f.visible}
              data-cy="lw-finding"
            >
              <button type="button" className="lw-finding-main" onClick={() => jump(f.uid)} aria-label={`Go to ${f.label || f.tool} ${i + 1}`}>
                <span className="lw-mono lw-finding-n">{i + 1}</span>
                <span className="lw-finding-text">
                  <span className="lw-finding-label">{f.label || f.tool}</span>
                  {f.where && <span className="lw-finding-where">{f.where}</span>}
                </span>
                <span className="lw-mono lw-finding-value">{f.values.join(' · ')}</span>
              </button>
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
                <button
                  type="button"
                  className="lw-btn lw-btn--icon lw-finding-act"
                  aria-label="Delete finding"
                  data-cy="lw-finding-delete"
                  onClick={() => measurementService.remove(f.uid)}
                >
                  <Icon name="trash" size={16} />
                </button>
              </Tip>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

/** Right-hand panels from Leniewer extensions only; the engine's are not shown. */
export function useLeniewerPanels(servicesManager) {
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

export function Inspector({ servicesManager, commandsManager, extensionManager, tab, setTab, onClose }) {
  const panels = useLeniewerPanels(servicesManager);
  const current = panels.find(p => p.id === tab);
  const PanelContent = current?.content;

  return (
    <aside className="lw-insp" data-cy="lw-inspector" aria-label="Inspector">
      <div className="lw-insp-head" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'findings'} className="lw-tab" onClick={() => setTab('findings')} data-cy="lw-tab-findings">
          Findings
        </button>
        {panels.map(p => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={tab === p.id}
            className="lw-tab"
            onClick={() => setTab(p.id)}
            data-cy={`${String(p.id).split('.').pop()}-btn`}
          >
            {p.label || p.iconLabel || p.name}
          </button>
        ))}
        <span className="lw-flex-1" />
        <Tip content="Hide inspector">
          <button type="button" className="lw-btn lw-btn--icon" onClick={onClose} aria-label="Hide inspector" data-cy="lw-inspector-close">
            <Icon name="chevron-right" size={16} />
          </button>
        </Tip>
      </div>
      <div className="lw-insp-body">
        {tab === 'findings' || !PanelContent ? (
          <Findings servicesManager={servicesManager} commandsManager={commandsManager} />
        ) : (
          <PanelContent servicesManager={servicesManager} commandsManager={commandsManager} extensionManager={extensionManager} />
        )}
      </div>
    </aside>
  );
}
