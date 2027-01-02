import { DicomMetadataStore } from '@ohif/core';
import { arrangePlanes } from '../overlays/planes';
import { currentStudyUid, matchOf, onStudiesChanged, openStudyUids } from '../overlays/useStudyRelation';
import { chooseVolumeSeries, isVolumeProtocol, VOLUME_SERIES } from '../toolbar/volumeTools';
import { StudyRelation } from '../worklist/patientMatch';
import { studyIndex } from './common';
import hpCurrent from './hpCurrent';

/**
 * Which studies may be hung without the reader asking: the one being read and,
 * in a comparison slot, a confirmed prior. Every arrangement goes through the
 * engine's hanging protocol service, so the rule is applied there.
 */
const WRAPPED = Symbol('leniewer.hangStudies');

/** Series the reader put in a pane, and what their study was then to the one being read. */
const placed = new Map<string, StudyRelation>();

/** Hung without being asked for. `unknown`: there is nothing to compare with yet. */
const BY_ITSELF: StudyRelation[] = ['current', 'prior', 'unknown'];

/** The study being read first, though it did not come: then its place stays empty. */
function studiesToHang(displaySetService: any): any[] {
  const open = openStudyUids(displaySetService).map(uid => DicomMetadataStore.getStudy(uid)).filter(Boolean);
  const uid = currentStudyUid();
  return !uid || open[0]?.StudyInstanceUID === uid ? open : [{ StudyInstanceUID: uid, series: [], ModalitiesInStudy: [] }, ...open];
}

const volumeRule = { attribute: VOLUME_SERIES, required: true, constraint: { equals: { value: true } } };

/** The engine leaves everything off a volume seen from outside, also whose it is. */
const sayWhose = (viewport: any) => {
  const { hideOverlays, ...rest } = viewport.viewportOptions?.customViewportProps ?? {};
  return hideOverlays ? { ...viewport, viewportOptions: { ...viewport.viewportOptions, customViewportProps: rest } } : viewport;
};

/** The engine's own arrangements choose among all open studies. Volume views take the reader's series, others the study being read. */
function bindProtocol(protocol: any, volume: boolean) {
  const bind = (selector: any) =>
    volume
      ? { ...selector, seriesMatchingRules: [...(selector.seriesMatchingRules ?? []), volumeRule] }
      : { ...selector, studyMatchingRules: [...(selector.studyMatchingRules ?? []), studyIndex(0)] };
  return {
    ...protocol,
    [WRAPPED]: true,
    stages: protocol.stages?.map((stage: any) => ({ ...stage, viewports: stage.viewports?.map(sayWhose) })),
    displaySetSelectors: Object.fromEntries(Object.entries(protocol.displaySetSelectors ?? {}).map(([id, s]) => [id, bind(s)])),
  };
}

function bindEngineProtocols(service: any) {
  service.addProtocol('default', hpCurrent);
  for (const [id, protocol] of [...service.protocols]) {
    if (id === 'default' || id.startsWith('@leniewer/') || protocol[WRAPPED]) continue;
    const volume = isVolumeProtocol(service, id);
    const bound =
      typeof protocol === 'function'
        ? Object.assign((...args: any[]) => {
            const made = protocol(...args);
            return { ...made, protocol: bindProtocol(made.protocol, volume) };
          }, { [WRAPPED]: true })
        : bindProtocol(id === 'mpr' ? arrangePlanes(protocol) : protocol, volume);
    service.protocols.set(id, bound);
  }
}

export function installStudyHanging({ servicesManager }: any): () => void {
  const { hangingProtocolService: service, viewportGridService, displaySetService } = servicesManager.services;
  placed.clear();
  chooseVolumeSeries(undefined);
  bindEngineProtocols(service);

  if (!service.run[WRAPPED]) {
    const { run, setProtocol } = service;
    const hang = function (this: any, data: any, protocolId: unknown, ...rest: unknown[]) {
      const studies = studiesToHang(displaySetService);
      if (!studies.length) return run.call(this, data, protocolId, ...rest);
      const asked = { ...data, studies, activeStudy: studies[0] };
      this.activeStudy = studies[0];
      try {
        return run.call(this, asked, protocolId, ...rest);
      } catch (e) {
        // The engine stops on an arrangement it does not have; a volume view that fails is said by its button.
        const known = typeof protocolId === 'string' && this.protocols.has(protocolId);
        if (protocolId === 'default' || (known && isVolumeProtocol(this, protocolId as string))) throw e;
        console.error('Leniewer: this arrangement failed; showing the current study alone.', e);
        return run.call(this, asked, 'default');
      }
    };
    hang[WRAPPED] = true;
    service.run = hang;

    service.setProtocol = function (this: any, protocolId: string, options: any, ...rest: unknown[]) {
      takeStock(this, displaySetService);
      const shown = onScreen(viewportGridService);
      const map = options?.displaySetSelectorMap;
      const kept = map && Object.fromEntries(Object.entries(map).filter(([, uids]) => (uids as string[] | null)?.every(uid => mayReturn(displaySetService, uid, shown))));
      return setProtocol.call(this, protocolId, map ? { ...options, displaySetSelectorMap: kept } : options, ...rest);
    };

    const { setDisplaySetsForViewports: place, setLayout, set } = viewportGridService;
    viewportGridService.setDisplaySetsForViewports = function (this: unknown, updates: any[], ...rest: unknown[]) {
      // What is on screen already was not chosen by this step.
      const shown = onScreen(viewportGridService);
      const chosen: string[] = settling ? [] : (updates ?? []).flatMap(u => u?.displaySetInstanceUIDs ?? []);
      chosen.filter(uid => !shown.has(uid)).forEach(uid => placed.set(uid, relationOf(displaySetService, uid)));
      return place.call(this, updates, ...rest);
    };

    // Every way back to an earlier arrangement (grid, one-up, leaving a volume view) ends in one of these two.
    viewportGridService.setLayout = function (this: unknown, layout: any, ...rest: unknown[]) {
      const shown = onScreen(viewportGridService);
      const find = layout?.findOrCreateViewport;
      const once = !isVolumeProtocol(service, service.getState().protocolId);
      const panes = new Map<unknown, any>(); // asked again for the same pane, the answer is the same
      const checked = (position: number, ...args: unknown[]) => {
        if (!panes.has(position)) panes.set(position, settled(servicesManager, find(position, ...args), shown, once));
        return panes.get(position);
      };
      return setLayout.call(this, find ? { ...layout, findOrCreateViewport: checked } : layout, ...rest);
    };
    viewportGridService.set = function (this: unknown, state: any, ...rest: unknown[]) {
      if (!state?.viewports) return set.call(this, state, ...rest);
      const shown = onScreen(viewportGridService);
      const viewports = new Map<string, any>();
      state.viewports.forEach((vp: any, id: string) => {
        const next = settled(servicesManager, vp, shown, true);
        if (next !== vp) next.viewportOptions.presentationIds = viewportGridService.getPresentationIds({ viewport: next, viewports: state.viewports });
        viewports.set(id, next);
      });
      return set.call(this, { ...state, viewports }, ...rest);
    };
  }

  // Images may say what the first ones did not: then a study hung as a prior leaves its slot.
  const evict = () => {
    const updates: any[] = [];
    let left = 0;
    viewportGridService.getState().viewports?.forEach((vp: any, viewportId: string) => {
      // What the reader put on screen stays there, whatever it turns out to be.
      const uids: string[] = vp?.displaySetInstanceUIDs ?? [];
      if (uids.every(uid => placed.has(uid) || BY_ITSELF.includes(relationOf(displaySetService, uid)))) return void (left += uids.length);
      const next = settled(servicesManager, vp, new Set());
      left += next.displaySetInstanceUIDs.length;
      updates.push({ viewportId, displaySetInstanceUIDs: next.displaySetInstanceUIDs, displaySetOptions: next.displaySetOptions });
    });
    if (!updates.length) return;
    // A volume view with nothing left to show: back to the arrangement for reading.
    if (!left && isVolumeProtocol(service, service.getState().protocolId)) return arrangeAfresh(servicesManager);
    placeInSlots(viewportGridService, updates);
  };
  return onStudiesChanged(displaySetService, evict);
}

const relationOf = (displaySetService: any, uid: string): StudyRelation => {
  const study = displaySetService.getDisplaySetByUID(uid)?.StudyInstanceUID;
  return study ? matchOf(displaySetService, study).relation : 'unknown';
};

const onScreen = (viewportGridService: any): Set<string> =>
  new Set([...(viewportGridService.getState().viewports?.values() ?? [])].flatMap((v: any) => v?.displaySetInstanceUIDs ?? []));

/**
 * Whether a series may come to a pane without the reader asking now. One that
 * the reader put there may, unless it was called a prior then, or was not yet
 * known not to be one: that choice was made without the reason to check it.
 */
function mayReturn(displaySetService: any, uid: string, shown: Set<string>): boolean {
  if (BY_ITSELF.includes(relationOf(displaySetService, uid))) return true;
  const then = placed.get(uid);
  return !!then && (shown.has(uid) || !BY_ITSELF.includes(then));
}

let settling = false;
function placeInSlots(viewportGridService: any, updates: any[]) {
  settling = true;
  try {
    viewportGridService.setDisplaySetsForViewports(updates);
  } finally {
    settling = false;
  }
}

/** Studies opened since the last arrangement count too. */
function takeStock(service: any, displaySetService: any) {
  const active: any[] = displaySetService.getActiveDisplaySets();
  const known = (service.displaySets ?? []).filter((d: any) => active.includes(d));
  service.displaySets = [...known, ...active.filter(d => !known.includes(d))];
  const studies = studiesToHang(displaySetService);
  if (studies.length) {
    service.studies = studies;
    service.activeStudy = studies[0];
  }
}

/** The series the arrangement has for a slot now. */
function seriesForSlot({ hangingProtocolService: service, displaySetService }: any, slot?: { id?: string; matchedDisplaySetsIndex?: number }): string | undefined {
  const selector = slot?.id && service.protocol?.displaySetSelectors?.[slot.id];
  if (!selector) return undefined;
  takeStock(service, displaySetService);
  const uid = service._matchImages(selector).matchingScores?.[slot!.matchedDisplaySetsIndex || 0]?.displaySetInstanceUID;
  return uid && BY_ITSELF.includes(relationOf(displaySetService, uid)) ? uid : undefined;
}

/** A pane as it may be shown now: a series that may not return gives way to the next one for its slot, or to an empty pane with its reason. */
function settled({ services }: any, vp: any, shown: Set<string>, once = false): any {
  const uids: string[] = vp?.displaySetInstanceUIDs ?? [];
  if (uids.every(uid => mayReturn(services.displaySetService, uid, shown))) {
    // Being on screen in one pane is no reason to come back in a second.
    if (once) uids.forEach(uid => shown.delete(uid));
    return vp;
  }
  const [slot] = vp.displaySetOptions ?? [];
  const next = seriesForSlot(services, slot);
  return {
    ...vp,
    displaySetInstanceUIDs: next ? [next] : [],
    displaySetOptions: [slot ?? {}],
    // Zoom, window and position belonged to the other series.
    viewportOptions: { ...vp.viewportOptions, presentationIds: undefined },
  };
}

/** Hangs everything again, starting from the study being read. */
export function arrangeAfresh({ services }: any) {
  chooseVolumeSeries(undefined);
  services.hangingProtocolService.run({ displaySets: [...services.displaySetService.getActiveDisplaySets()] });
}

/** After a study came late: gives it the slot that was waiting for it, and leaves the other panes as they are. */
export function fillEmptySlots(servicesManager: any) {
  const { hangingProtocolService: service, viewportGridService } = servicesManager.services;
  const { viewports, isHangingProtocolLayout } = viewportGridService.getState();
  const panes: any[] = [...(viewports?.values() ?? [])];
  const full = panes.filter(v => v.displaySetInstanceUIDs?.length);
  if (full.length === panes.length) return;
  if (!isHangingProtocolLayout) {
    // A layout the reader chose: only a pane that was emptied waits for something.
    const updates = panes
      // One kept for a certain study has a rule of its own (layout/keptPanes.ts).
      .filter(v => !v.displaySetInstanceUIDs?.length && !v.displaySetOptions?.[0]?.leniewerStudy)
      .map(v => ({ viewportId: v.viewportId, uid: seriesForSlot(servicesManager.services, v.displaySetOptions?.[0]), displaySetOptions: v.displaySetOptions }))
      .filter(u => u.uid)
      .map(({ uid, ...u }) => ({ ...u, displaySetInstanceUIDs: [uid] }));
    if (updates.length) placeInSlots(viewportGridService, updates);
    return;
  }
  // Nothing on screen yet: arrange everything afresh.
  if (!full.length) return arrangeAfresh(servicesManager);
  const { protocolId, stageIndex, activeStudyUID } = service.getState();
  if (isVolumeProtocol(service, protocolId)) return;
  const displaySetSelectorMap: Record<string, string[]> = {};
  full.forEach(v => {
    const slot = v.displaySetOptions?.[0];
    if (slot?.id) displaySetSelectorMap[`${activeStudyUID}:${slot.id}:${slot.matchedDisplaySetsIndex || 0}`] = v.displaySetInstanceUIDs;
  });
  service.setProtocol(protocolId, { stageIndex, displaySetSelectorMap });
}
