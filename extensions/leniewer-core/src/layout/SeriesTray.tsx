import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDrag } from 'react-dnd';
import { cache as csCache } from '@cornerstonejs/core';
import { utils } from '@ohif/core';
import { Icon, ScanLine, Tip } from '../ui';
import { onCannotShowChanged } from '../nonImage/item';
import { currentStudyUid } from '../overlays/useStudyRelation';
import { isSamePatient, patientOf, RELATION_LABEL, StudyRelation, studyRelation } from '../worklist/patientMatch';

const { formatDate } = utils;

/**
 * Series tray (Darkroom): the studies in view, newest current on top, priors
 * marked in the Prior colour, every series as a thumbnail with its own load
 * line. One click shows a series in the active viewport; drag drops it on any
 * viewport. Other studies of the same patient are listed below and load on
 * click. Replaces the engine's study browser.
 */

type Series = {
  uid: string;
  studyUid: string;
  modality: string;
  description: string;
  seriesNumber?: number;
  count: number;
  imageIds: string[];
  supported: boolean;
  /** Not an image: what it is called, e.g. "12-lead ECG". */
  itemName?: string;
  /** Why it cannot be shown, when that is known. */
  cannotShow?: string;
};

type StudyGroup = {
  studyUid: string;
  date: string;
  time: string;
  description: string;
  isCurrent: boolean;
  relation: StudyRelation;
  monthsBefore: number | null;
  series: Series[];
};

type OtherStudy = {
  studyInstanceUid: string;
  date: string;
  description: string;
  modalities: string;
  verified: boolean;
  patientName: string;
  patientBirthDate: string;
};

const NO_IMAGE = new Set(['SR', 'SEG', 'RTSTRUCT', 'RTPLAN', 'RTDOSE', 'PR', 'KO', 'DOC', 'ECG', 'OT']);

function monthsBetween(a: string, b: string): number | null {
  if (!a || !b || a.length < 8 || b.length < 8) return null;
  const m = (Number(a.slice(0, 4)) - Number(b.slice(0, 4))) * 12 + (Number(a.slice(4, 6)) - Number(b.slice(4, 6)));
  return m;
}

function priorLabel(months: number | null) {
  if (months === null) return 'Prior';
  if (months <= 0) return 'Prior · same month';
  if (months < 24) return `Prior · ${months} mo earlier`;
  return `Prior · ${Math.round(months / 12)} y earlier`;
}

function useStudyGroups(servicesManager, dataSource): StudyGroup[] {
  const { displaySetService } = servicesManager.services;
  const [groups, setGroups] = useState<StudyGroup[]>([]);

  useEffect(() => {
    const compute = () => {
      const byStudy = new Map<string, { inst: any; series: Series[] }>();
      for (const ds of displaySetService.getActiveDisplaySets()) {
        const inst = ds?.instances?.[0] || ds?.instance;
        const studyUid = ds.StudyInstanceUID ?? inst?.StudyInstanceUID;
        if (!studyUid) continue;
        let imageIds: string[] = [];
        try {
          imageIds = dataSource?.getImageIdsForDisplaySet?.(ds) ?? [];
        } catch {
          imageIds = [];
        }
        const entry = byStudy.get(studyUid) ?? { inst, series: [] };
        entry.series.push({
          uid: ds.displaySetInstanceUID,
          studyUid,
          modality: ds.Modality ?? '',
          description: ds.SeriesDescription ?? '',
          seriesNumber: ds.SeriesNumber,
          count: ds.numImageFrames ?? ds.instances?.length ?? imageIds.length,
          imageIds,
          itemName: ds.leniewerItem?.name,
          cannotShow: ds.leniewerItem?.notice ?? ds.leniewerItem?.cannotShow,
          supported: !ds.leniewerItem && !ds.unsupported && !NO_IMAGE.has(ds.Modality),
        });
        byStudy.set(studyUid, entry);
      }
      const primary = currentStudyUid();
      const list = [...byStudy.entries()].map(([studyUid, { inst, series }]) => ({
        studyUid,
        inst,
        date: inst?.StudyDate ?? '',
        time: inst?.StudyTime ?? '',
        description: inst?.StudyDescription ?? '',
        isCurrent: false,
        relation: 'unknown' as StudyRelation,
        monthsBefore: null as number | null,
        series: series.sort((a, b) => (a.seriesNumber ?? 0) - (b.seriesNumber ?? 0)),
      }));
      // Without the study asked for first, no other study is called current in its place.
      const current = primary
        ? list.find(g => g.studyUid === primary)
        : [...list].sort((a, b) => b.date.localeCompare(a.date))[0];
      for (const g of list) {
        g.isCurrent = g === current;
        g.relation = studyRelation(primary ?? current?.studyUid, current?.inst, g.inst);
        g.monthsBefore = g.isCurrent ? null : monthsBetween(current?.date ?? '', g.date);
      }
      list.sort((a, b) => (a.isCurrent ? -1 : b.isCurrent ? 1 : b.date.localeCompare(a.date)));
      setGroups(list);
    };
    compute();
    const subs = [
      displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, compute),
      displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_CHANGED, compute),
      displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_REMOVED, compute),
    ];
    const stopNotices = onCannotShowChanged(compute);
    return () => {
      stopNotices();
      subs.forEach(s => s.unsubscribe());
    };
  }, [displaySetService, dataSource]);

  return groups;
}

/** Which display sets are on screen, and which is in the active viewport. */
function useShown(servicesManager) {
  const { viewportGridService } = servicesManager.services;
  const read = useCallback(() => {
    const state = viewportGridService.getState();
    const shown = new Set<string>();
    let active = new Set<string>();
    state.viewports?.forEach((vp, id) => {
      const uids: string[] = vp?.displaySetInstanceUIDs ?? [];
      uids.forEach(u => shown.add(u));
      if (id === state.activeViewportId) active = new Set(uids);
    });
    return { shown, active };
  }, [viewportGridService]);
  const [state, setState] = useState(read);
  useEffect(() => {
    const update = () => setState(read());
    const subs = [
      viewportGridService.subscribe(viewportGridService.EVENTS.GRID_STATE_CHANGED, update),
      viewportGridService.subscribe(viewportGridService.EVENTS.ACTIVE_VIEWPORT_ID_CHANGED, update),
      viewportGridService.subscribe(viewportGridService.EVENTS.LAYOUT_CHANGED, update),
    ];
    return () => subs.forEach(s => s.unsubscribe());
  }, [viewportGridService, read]);
  return state;
}

/** Fraction of a series' images in the image cache, refreshed while loading. */
function useLoadedFraction(imageIds: string[]) {
  const [fraction, setFraction] = useState(0);
  useEffect(() => {
    if (!imageIds.length) return;
    let timer: number | undefined;
    const tick = () => {
      let n = 0;
      for (const id of imageIds) if (csCache.getImage?.(id)) n++;
      const f = n / imageIds.length;
      setFraction(f);
      if (f < 1) timer = window.setTimeout(tick, 600);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [imageIds]);
  return fraction;
}

function useThumbnail(series: Series, getImageSrc?: (imageId: string) => Promise<string>) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const id = series.imageIds[Math.floor(series.imageIds.length / 2)];
    if (!series.supported || !id || !getImageSrc) return;
    getImageSrc(id)
      .then(s => live && setSrc(s))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [series, getImageSrc]);
  return src;
}

function SeriesThumb({
  series,
  isPrior,
  inActive,
  onScreen,
  compact,
  getImageSrc,
  onOpen,
}: {
  series: Series;
  isPrior: boolean;
  inActive: boolean;
  onScreen: boolean;
  compact: boolean;
  getImageSrc?: (imageId: string) => Promise<string>;
  onOpen: (uid: string) => void;
}) {
  const src = useThumbnail(series, getImageSrc);
  const loaded = useLoadedFraction(series.imageIds);
  const [, drag] = useDrag({
    type: 'displayset',
    item: { type: 'displayset', displaySetInstanceUID: series.uid },
  });
  const name = [series.modality, series.description].filter(Boolean).join(' ');
  const tip = series.cannotShow
    ? `${series.itemName}: cannot be shown. ${series.cannotShow}`
    : `${name || 'Series'} · ${series.itemName ?? `${series.count} images`}. Click to show in the active viewport, or drag onto a viewport.`;
  return (
    <Tip content={tip} side="right">
      <button
        ref={drag}
        type="button"
        onClick={() => onOpen(series.uid)}
        className="lw-thumb"
        data-active={inActive}
        data-shown={onScreen}
        data-prior={isPrior}
        data-cy="lw-series-thumb"
        data-cannot-show={!!series.cannotShow}
        aria-label={series.cannotShow ? `${name}: ${tip}` : `Show ${name || 'series'} in the active viewport`}
      >
        <span className="lw-thumb-img">
          {src ? <img src={src} alt="" draggable={false} /> : <span className="lw-thumb-empty">{series.itemName ?? (series.modality || '—')}</span>}
          {series.cannotShow && <Icon name="info" size={16} className="lw-thumb-notice" />}
        </span>
        {!compact && (
          <span className="lw-thumb-label">
            <span className="lw-thumb-name">{name || 'Series'}</span>
            {!series.itemName && <span className="lw-mono">{series.count}</span>}
          </span>
        )}
        {series.imageIds.length > 0 && loaded < 1 && (
          <ScanLine className="lw-thumb-load" progress={loaded * 100} tone={isPrior ? 'prior' : 'iris'} label="Series loading" />
        )}
      </button>
    </Tip>
  );
}

export function SeriesTray({ servicesManager, commandsManager, extensionManager, compact, onToggleCompact }) {
  const { displaySetService, customizationService, viewportGridService, hangingProtocolService } = servicesManager.services;
  const dataSource = extensionManager.getActiveDataSource()?.[0];
  const groups = useStudyGroups(servicesManager, dataSource);
  const { shown, active } = useShown(servicesManager);
  const [others, setOthers] = useState<OtherStudy[]>([]);
  const fetchedFor = useRef<string | null>(null);

  const getImageSrc = useMemo(() => {
    try {
      const utilities = extensionManager.getModuleEntry('@ohif/extension-cornerstone.utilityModule.common');
      const { cornerstone } = utilities.exports.getCornerstoneLibraries();
      return (imageId: string) =>
        new Promise<string>((resolve, reject) => {
          const canvas = document.createElement('canvas');
          cornerstone.utilities
            .loadImageToCanvas({ canvas, imageId, thumbnail: true })
            .then(() => resolve(canvas.toDataURL()))
            .catch(reject);
        });
    } catch {
      return undefined;
    }
  }, [extensionManager]);

  // Other studies of the same patient, for loading on demand.
  const currentUid = groups.find(g => g.isCurrent)?.studyUid;
  useEffect(() => {
    if (!currentUid || !dataSource?.query?.studies?.search || fetchedFor.current === currentUid) return;
    fetchedFor.current = currentUid;
    const inst = displaySetService.getActiveDisplaySets().find(ds => ds.StudyInstanceUID === currentUid)?.instances?.[0];
    const mrn = inst?.PatientID;
    if (!mrn) return;
    const me = patientOf(inst);
    dataSource.query.studies
      .search({ patientId: mrn, disableWildcard: true })
      .then((rows: any[]) =>
        setOthers(
          (rows ?? [])
            .filter(r => r.mrn === undefined || r.mrn === mrn)
            .map(r => ({
              studyInstanceUid: r.studyInstanceUid,
              date: r.date ?? '',
              description: r.description ?? '',
              modalities: r.modalities ?? '',
              patientName: r.patientName ?? '',
              patientBirthDate: r.patientBirthDate ?? '',
              // An MRN match alone is not the same patient: name and birth date must match too.
              verified: isSamePatient(me, { mrn: r.mrn ?? mrn, name: r.patientName, birthDate: r.patientBirthDate }),
            }))
        )
      )
      .catch(() => setOthers([]));
  }, [currentUid, dataSource, displaySetService]);

  const loadedStudyUids = new Set(groups.map(g => g.studyUid));
  const notLoaded = others
    .filter(o => !loadedStudyUids.has(o.studyInstanceUid))
    .sort((a, b) => b.date.localeCompare(a.date));
  // Opened from a prior, the patient may have newer studies: list them apart.
  const currentDate = groups.find(g => g.isCurrent)?.date ?? '';
  const newer = notLoaded.filter(o => currentDate && o.date > currentDate);
  const older = notLoaded.filter(o => !newer.includes(o));

  const otherRows = (list: OtherStudy[]) =>
    list.map(o =>
      o.verified ? (
        <button key={o.studyInstanceUid} type="button" className="lw-tray-row" onClick={() => loadStudy(o.studyInstanceUid)} data-cy="lw-tray-older-study">
          <span className="lw-tray-row-desc">{o.description || o.modalities || 'Study'}</span>
          <span className="lw-mono">{o.date ? formatDate(o.date) : ''}</span>
        </button>
      ) : (
        // Never one click away: same MRN but a different name or birth date.
        <div key={o.studyInstanceUid} className="lw-tray-mismatch" data-cy="lw-tray-mismatch">
          <span className="lw-tray-row-desc">{o.description || o.modalities || 'Study'}</span>
          <span className="lw-tray-mismatch-note">
            Same MRN, different name or birth date ({o.patientName || 'no name'}
            {o.patientBirthDate ? `, ${formatDate(o.patientBirthDate)}` : ''}). Not offered for comparison; open it from the worklist after checking.
          </span>
        </div>
      )
    );

  const open = useCallback(
    async (displaySetInstanceUID: string) => {
      // The engine's placement rules (hanging-protocol aware), without its UI.
      const custom = customizationService.getCustomization('studyBrowser.thumbnailDoubleClickCallback') as any;
      const args = {
        activeViewportId: viewportGridService.getActiveViewportId(),
        commandsManager,
        servicesManager,
        isHangingProtocolLayout: viewportGridService.getState().isHangingProtocolLayout,
        appConfig: extensionManager.appConfig,
      };
      const handlers = (custom?.callbacks ?? []).map(cb => cb(args));
      if (!handlers.length) {
        const viewports = hangingProtocolService.getViewportsRequireUpdate(args.activeViewportId, displaySetInstanceUID, args.isHangingProtocolLayout);
        viewportGridService.setDisplaySetsForViewports(viewports);
        return;
      }
      for (const h of handlers) await h(displaySetInstanceUID);
    },
    [customizationService, viewportGridService, commandsManager, servicesManager, extensionManager, hangingProtocolService]
  );

  const loadStudy = (uid: string) => {
    if (displaySetService.getActiveDisplaySets().some(ds => ds.StudyInstanceUID === uid)) return;
    dataSource?.retrieve?.series?.metadata?.({ StudyInstanceUID: uid });
  };

  return (
    <aside className="lw-tray" data-compact={compact} data-cy="lw-series-tray" aria-label="Series">
      <div className="lw-tray-head">
        {!compact && <span className="lw-tray-title">Series</span>}
        <Tip content={compact ? 'Show series names' : 'Thumbnails only'} side="right">
          <button type="button" className="lw-btn lw-btn--icon" onClick={onToggleCompact} aria-label={compact ? 'Expand series tray' : 'Collapse series tray'} data-cy="lw-tray-toggle">
            <Icon name={compact ? 'chevron-right' : 'chevron-left'} size={16} />
          </button>
        </Tip>
      </div>
      <div className="lw-tray-body">
        {!groups.length && (
          <div className="lw-tray-loading">
            <ScanLine label="Loading series" />
          </div>
        )}
        {groups.map(g => (
          <section key={g.studyUid} className="lw-tray-study" data-prior={!g.isCurrent} data-relation={g.relation} data-cy={`lw-tray-${g.relation}`}>
            <header className="lw-tray-study-head">
              <span className="lw-tray-study-tag">{g.relation === 'prior' && !compact ? priorLabel(g.monthsBefore) : RELATION_LABEL[g.relation]}</span>
              {!compact && <span className="lw-mono lw-tray-date">{g.date ? formatDate(g.date) : ''}</span>}
            </header>
            {!compact && g.description && <div className="lw-tray-study-desc">{g.description}</div>}
            <div className="lw-tray-grid">
              {g.series.map(s => (
                <SeriesThumb
                  key={s.uid}
                  series={s}
                  isPrior={!g.isCurrent}
                  inActive={active.has(s.uid)}
                  onScreen={shown.has(s.uid)}
                  compact={compact}
                  getImageSrc={getImageSrc}
                  onOpen={open}
                />
              ))}
            </div>
          </section>
        ))}
        {!compact && newer.length > 0 && (
          <section className="lw-tray-study" data-cy="lw-tray-newer">
            <header className="lw-tray-study-head">
              <span className="lw-tray-study-tag lw-tray-older">Newer studies</span>
            </header>
            {otherRows(newer)}
          </section>
        )}
        {!compact && older.length > 0 && (
          <section className="lw-tray-study" data-cy="lw-tray-older">
            <header className="lw-tray-study-head">
              <span className="lw-tray-study-tag lw-tray-older">Older studies</span>
            </header>
            {otherRows(older)}
          </section>
        )}
      </div>
    </aside>
  );
}
