import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDrag } from 'react-dnd';
import { cache as csCache } from '@cornerstonejs/core';
import { utils } from '@ohif/core';
import { Icon, ScanLine, Tip } from '../ui';
import { onCannotShowChanged } from '../nonImage/item';
import { fillEmptySlots } from '../hangingProtocols/hangStudies';
import { currentStudyUid, matchOf, onStudiesChanged, openStudy } from '../overlays/useStudyRelation';
import { useSameIdSearch, useSameIdStudies } from '../worklist/sameIdStudies';
import { WorklistStudy } from '../worklist/archiveSearch';
import { matchRecords, needsCheck, reasonText, recordsOf, RELATION_LABEL, relationText, strangeSeries, StudyMatch, whoText } from '../worklist/patientMatch';

const { formatDate } = utils;

/**
 * Series tray (Darkroom): the studies in view, newest current on top, priors
 * marked in the Prior colour, every series as a thumbnail with its own load
 * line. One click shows a series in the active viewport; drag drops it on any
 * viewport. Other studies with the same ID are listed below and load on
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
  /** Names another person than the first series of its study. */
  stranger?: StudyMatch;
};

type StudyGroup = {
  studyUid: string;
  date: string;
  time: string;
  description: string;
  isCurrent: boolean;
  match: StudyMatch;
  series: Series[];
};

type OtherStudy = WorklistStudy & { match: StudyMatch };

const NO_IMAGE = new Set(['SR', 'SEG', 'RTSTRUCT', 'RTPLAN', 'RTDOSE', 'PR', 'KO', 'DOC', 'ECG', 'OT']);

function MatchNote({ match }: { match: StudyMatch }) {
  const text = reasonText(match);
  if (!text) return null;
  return (
    <div className="lw-match-note" data-relation={match.relation} data-cy="lw-match-note">
      {text}
      {needsCheck(match.relation) && ` (${whoText(match, formatDate)})`}
    </div>
  );
}

function useStudyGroups(servicesManager, dataSource): StudyGroup[] {
  const { displaySetService } = servicesManager.services;
  const [groups, setGroups] = useState<StudyGroup[]>([]);

  useEffect(() => {
    const compute = () => {
      const byStudy = new Map<string, { inst: any; series: Series[]; strange: Map<string, StudyMatch> }>();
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
        const entry = byStudy.get(studyUid) ?? { inst, series: [], strange: strangeSeries(openStudy(displaySetService, studyUid)) };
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
          stranger: entry.strange.get(ds.SeriesInstanceUID),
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
        match: matchOf(displaySetService, studyUid),
        series: series.sort((a, b) => (a.seriesNumber ?? 0) - (b.seriesNumber ?? 0)),
      }));
      // Without the study asked for first, no other study is called current in its place.
      const current = primary
        ? list.find(g => g.studyUid === primary)
        : [...list].sort((a, b) => b.date.localeCompare(a.date))[0];
      for (const g of list) {
        g.isCurrent = g === current;
      }
      list.sort((a, b) => (a.isCurrent ? -1 : b.isCurrent ? 1 : b.date.localeCompare(a.date)));
      setGroups(list);
    };
    compute();
    const stopStudies = onStudiesChanged(displaySetService, compute);
    const stopNotices = onCannotShowChanged(compute);
    return () => {
      stopNotices();
      stopStudies();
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
  const strange = series.stranger && `${reasonText(series.stranger)} (${whoText(series.stranger, formatDate)})`;
  const tip = strange
    ? `${name || 'Series'}. ${strange}`
    : series.cannotShow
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
        data-stranger={!!strange}
        aria-label={series.cannotShow || strange ? `${name}: ${tip}` : `Show ${name || 'series'} in the active viewport`}
      >
        <span className="lw-thumb-img">
          {src ? <img src={src} alt="" draggable={false} /> : <span className="lw-thumb-empty">{series.itemName ?? (series.modality || '—')}</span>}
          {(series.cannotShow || strange) && <Icon name="info" size={16} className="lw-thumb-notice" />}
        </span>
        {!compact && (
          <span className="lw-thumb-label">
            <span className="lw-thumb-name">{name || 'Series'}</span>
            {!series.itemName && <span className="lw-mono">{series.count}</span>}
          </span>
        )}
        {!compact && strange && <span className="lw-match-note" data-relation={series.stranger!.relation} data-cy="lw-series-stranger">{strange}</span>}
        {series.imageIds.length > 0 && loaded < 1 && (
          <ScanLine className="lw-thumb-load" progress={loaded * 100} tone={isPrior ? 'prior' : 'iris'} label="Series loading" />
        )}
      </button>
    </Tip>
  );
}

export function SeriesTray({ servicesManager, commandsManager, extensionManager, compact, onToggleCompact }) {
  const { displaySetService, customizationService, viewportGridService, hangingProtocolService, uiNotificationService } = servicesManager.services;
  const dataSource = extensionManager.getActiveDataSource()?.[0];
  const groups = useStudyGroups(servicesManager, dataSource);
  const { shown, active } = useShown(servicesManager);
  useSameIdSearch(servicesManager, dataSource);
  const archive = useSameIdStudies();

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

  // Other studies filed under the same ID, for loading on demand.
  const loadedStudyUids = new Set(groups.map(g => g.studyUid));
  const current = recordsOf(openStudy(displaySetService, currentStudyUid()));
  const notLoaded: OtherStudy[] = archive.studies
    .filter(o => !loadedStudyUids.has(o.studyInstanceUid))
    .flatMap(o => {
      const match = matchRecords(current, [o.study]);
      return match ? [{ ...o, match }] : [];
    });
  const sections = [
    { id: 'lw-tray-newer', title: 'Newer studies', list: notLoaded.filter(o => o.match.relation === 'newer') },
    { id: 'lw-tray-older', title: 'Older studies', list: notLoaded.filter(o => o.match.relation === 'prior') },
    { id: 'lw-tray-others', title: 'Other studies with this ID', list: notLoaded.filter(o => !['newer', 'prior'].includes(o.match.relation)) },
  ].filter(s => s.list.length);

  const otherRow = (o: OtherStudy) => {
    const line = (
      <>
        <span className="lw-tray-row-desc">{o.description || o.modalities || 'Study'}</span>
        <span className="lw-mono">{o.date ? formatDate(o.date) : 'No date'}</span>
        <span className="lw-rel" data-relation={o.match.relation}>{relationText(o.match)}</span>
      </>
    );
    return needsCheck(o.match.relation) ? (
      // Never one click away; it can be ticked in the worklist.
      <div key={o.studyInstanceUid} className="lw-tray-mismatch" data-cy="lw-tray-mismatch">
        {line}
        <MatchNote match={o.match} />
        <span>Open it from the worklist after checking.</span>
      </div>
    ) : (
      <React.Fragment key={o.studyInstanceUid}>
        <button type="button" className="lw-tray-row" onClick={() => loadStudy(o.studyInstanceUid)} data-cy="lw-tray-older-study">
          {line}
        </button>
        <MatchNote match={o.match} />
      </React.Fragment>
    );
  };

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

  const loadStudy = async (uid: string) => {
    if (displaySetService.getActiveDisplaySets().some(ds => ds.StudyInstanceUID === uid)) return;
    try {
      await dataSource?.retrieve?.series?.metadata?.({ StudyInstanceUID: uid });
      fillEmptySlots(servicesManager);
    } catch {
      uiNotificationService?.show({ title: 'Series list', message: 'The study could not be loaded. Try again.', type: 'error', duration: 6000 });
    }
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
          <section key={g.studyUid} className="lw-tray-study" data-prior={g.match.relation === 'prior'} data-relation={g.match.relation} data-cy={`lw-tray-${g.match.relation}`}>
            <header className="lw-tray-study-head">
              <span className="lw-tray-study-tag">{compact ? RELATION_LABEL[g.match.relation] : relationText(g.match)}</span>
              {!compact && <span className="lw-mono lw-tray-date">{g.date ? formatDate(g.date) : ''}</span>}
            </header>
            {!compact && g.description && <div className="lw-tray-study-desc">{g.description}</div>}
            {!compact && <MatchNote match={g.match} />}
            <div className="lw-tray-grid">
              {g.series.map(s => (
                <SeriesThumb
                  key={s.uid}
                  series={s}
                  isPrior={g.match.relation === 'prior'}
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
        {!compact &&
          sections.map(({ id, title, list }) => (
            <section key={id} className="lw-tray-study" data-cy={id}>
              <header className="lw-tray-study-head">
                <span className="lw-tray-study-tag lw-tray-older">{title}</span>
              </header>
              {list.map(otherRow)}
            </section>
          ))}
        {!compact && current.length > 0 && archive.check === 'failed' && (
          <div className="lw-match-note" data-cy="lw-tray-not-checked">Could not check for priors</div>
        )}
      </div>
    </aside>
  );
}
