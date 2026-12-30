import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDrag } from 'react-dnd';
import { cache as csCache } from '@cornerstonejs/core';
import { Icon, ScanLine, Tip } from '../ui';
import { day } from '../ui/dates';
import { Words } from '../ui/Words';
import { RELATION_ICON } from '../overlays/studyTag';
import { viewName } from '../overlays/viewName';
import { onCannotShowChanged } from '../nonImage/item';
import { fillEmptySlots } from '../hangingProtocols/hangStudies';
import { focusPanes, keepFromImage } from './focus';
import { currentStudyUid, matchOf, onGridChanged, onStudiesChanged, openStudy } from '../overlays/useStudyRelation';
import { useSameIdSearch, useSameIdStudies } from '../worklist/sameIdStudies';
import { WorklistStudy } from '../worklist/archiveSearch';
import { matchRecords, needsCheck, reasonText, recordsOf, RELATION_LABEL, relationText, strangeSeries, StudyMatch, whoText } from '../worklist/patientMatch';

/**
 * Film strip: the studies in view, current first, every series as a film with
 * its own load line. One click shows a series in the active pane; a drag drops
 * it on any pane. Other studies with the same ID are listed below and load on
 * click. Narrow and wide hold the same text.
 */

type Series = {
  uid: string;
  studyUid: string;
  modality: string;
  /** "CT Lung 3 mm", or for a mammogram its view, "R CC". */
  name: string;
  seriesNumber?: number;
  count: number;
  imageIds: string[];
  supported: boolean;
  /** Not an image: what it is called, e.g. "12-lead ECG". */
  itemName?: string;
  /** Why it cannot be shown, when that is known. */
  cannotShow?: string;
  /** Contradicts the first series of its study. */
  stranger?: StudyMatch;
};

function filmName(ds: any): string {
  const view = ds.Modality === 'MG' && ds.instances?.length === 1 && viewName(ds.instances[0]);
  if (view) return view;
  const [modality, description] = [ds.Modality ?? '', String(ds.SeriesDescription ?? '').trim()];
  return new RegExp(`^${modality}(?![a-z0-9])`, 'i').test(description) ? description : [modality, description].filter(Boolean).join(' ');
}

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
      {needsCheck(match.relation) && ` (${whoText(match, day)})`}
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
        // The engine's own copies, made while a report opens: a film appearing then would move the one being double-clicked.
        if (ds.excludeFromThumbnailBrowser) continue;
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
          name: filmName(ds),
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
    update();
    return onGridChanged(viewportGridService, update);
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

/** Without an answer for this long, the request has been lost: the engine drops waiting ones when a view needs others. */
const LOST_MS = 5_000;
const LONGEST_PAUSE_MS = 30_000;

/** The middle image of a series. It is asked for again until it is drawn. */
function useThumbnail(series: Series, getImageSrc?: (imageId: string) => Promise<string>) {
  const [src, setSrc] = useState<string | null>(null);
  const id = series.supported ? series.imageIds[Math.floor(series.imageIds.length / 2)] : undefined;
  useEffect(() => {
    if (!id || !getImageSrc) return;
    let done = false;
    let timer = 0;
    const ask = (pause: number) => {
      let gone = false;
      const again = () => {
        if (done || gone) return;
        gone = true;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => ask(Math.min(2 * pause, LONGEST_PAUSE_MS)), pause);
      };
      timer = window.setTimeout(again, LOST_MS);
      getImageSrc(id).then(drawn => {
        // Late is as good as in time.
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        setSrc(drawn);
      }, again);
    };
    ask(1_000);
    return () => {
      done = true;
      window.clearTimeout(timer);
    };
  }, [id, getImageSrc]);
  return src;
}

function Film({
  series,
  isPrior,
  inActive,
  onScreen,
  getImageSrc,
  onOpen,
}: {
  series: Series;
  isPrior: boolean;
  inActive: boolean;
  onScreen: boolean;
  getImageSrc?: (imageId: string) => Promise<string>;
  onOpen: (uid: string) => void;
}) {
  const src = useThumbnail(series, getImageSrc);
  const loaded = useLoadedFraction(series.imageIds);
  const [{ dragging }, drag] = useDrag({
    type: 'displayset',
    item: { type: 'displayset', displaySetInstanceUID: series.uid },
    collect: monitor => ({ dragging: monitor.isDragging() }),
  });
  const name = series.name || 'Series';
  const strange = series.stranger && `${reasonText(series.stranger)} (${whoText(series.stranger, day)})`;
  const count = series.itemName ?? `${series.count} image${series.count === 1 ? '' : 's'}`;
  const tip = strange
    ? `${name}. ${strange}`
    : series.cannotShow
    ? `${series.itemName}: cannot be shown. ${series.cannotShow}`
    : `${name} · ${count}. Click to show in the active pane, or drag onto a pane.`;
  return (
    <Tip content={tip} side="right">
      <button
        ref={drag}
        type="button"
        onClick={e => {
          onOpen(series.uid);
          // Opened with the mouse, the keyboard goes with the image.
          if (e.detail) focusPanes();
        }}
        className="lw-film"
        data-active={inActive}
        data-shown={onScreen}
        data-dragging={dragging}
        data-cy="lw-series-thumb"
        data-cannot-show={!!series.cannotShow}
        data-stranger={!!strange}
        aria-label={series.cannotShow || strange ? `${name}: ${tip}` : `Show ${name} in the active pane`}
      >
        <span className="lw-film-img">
          {src ? <img src={src} alt="" draggable={false} /> : <span className="lw-film-empty">{series.itemName ?? (series.modality || 'No image')}</span>}
          {(series.cannotShow || strange) && <Icon name={strange ? 'warning' : 'info'} size={16} className="lw-thumb-notice" />}
          {series.imageIds.length > 0 && loaded < 1 && (
            <ScanLine className="lw-film-load" progress={loaded * 100} tone={isPrior ? 'prior' : 'accent'} label="Series loading" />
          )}
        </span>
        <span className="lw-film-label">
          <span className="lw-thumb-name"><Words text={name} /></span>
          {!series.itemName && <span className="lw-mono">{series.count}</span>}
        </span>
        {strange && <span className="lw-match-note" data-relation={series.stranger!.relation} data-cy="lw-series-stranger">{strange}</span>}
      </button>
    </Tip>
  );
}

export function FilmStrip({ servicesManager, commandsManager, extensionManager, hotkeysManager, wide, opening }) {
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
        <span className="lw-tray-row-desc" title={o.description}><Words text={o.description || o.modalities || 'Study'} /></span>
        <span className="lw-mono">{o.date ? day(o.date) : 'No date'}</span>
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
      // The engine's own handler refuses a report, without a word, while there are findings.
      const isReport = displaySetService.getDisplaySetByUID(displaySetInstanceUID)?.Modality === 'SR';
      const handlers = isReport ? [] : (custom?.callbacks ?? []).map(cb => cb(args));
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

  const priors = groups.filter(g => g.match.relation === 'prior');
  return (
    <nav className="lw-strip" data-wide={wide} data-cy="lw-series-tray" data-region="strip" aria-label="Series" onKeyDown={keepFromImage(hotkeysManager)} onKeyPress={keepFromImage(hotkeysManager)}>
      <div className="lw-strip-scroll">
        {!groups.length && (opening ? <ScanLine label="Loading series" /> : <p className="lw-strip-none">No series in this study</p>)}
        {groups.map(g => (
          <section key={g.studyUid} className="lw-strip-study" data-relation={g.match.relation} data-cy={`lw-tray-${g.match.relation}`}>
            <h2>
              <Icon name={RELATION_ICON[g.match.relation]} size={14} />
              <span className="lw-tray-study-tag">{RELATION_LABEL[g.match.relation]}</span>
              {g === priors[0] && (
                <span className="lw-strip-count" data-cy="leniewer-prior-chip" aria-label={`${priors.length} prior${priors.length > 1 ? 's' : ''}`} title={`${priors.length} prior${priors.length > 1 ? 's' : ''}`}>
                  {priors.length}
                </span>
              )}
            </h2>
            <p>
              <span className="lw-strip-date">{day(g.date) || 'No date'}</span>
              {g.match.gap && <span data-cy="lw-tray-gap">{g.match.gap}</span>}
              {g.description && <span className="lw-strip-desc" title={g.description}><Words text={g.description} /></span>}
            </p>
            <MatchNote match={g.match} />
            <div className="lw-films">
              {g.series.map(s => (
                <Film key={s.uid} series={s} isPrior={g.match.relation === 'prior'} inActive={active.has(s.uid)} onScreen={shown.has(s.uid)} getImageSrc={getImageSrc} onOpen={open} />
              ))}
            </div>
          </section>
        ))}
        {sections.map(({ id, title, list }) => (
          <section key={id} className="lw-strip-study" data-cy={id}>
            <h2>{title}</h2>
            {list.map(otherRow)}
          </section>
        ))}
        {current.length > 0 && archive.check === 'failed' && (
          <div className="lw-match-note" data-cy="lw-tray-not-checked">Could not check for priors</div>
        )}
      </div>
    </nav>
  );
}
