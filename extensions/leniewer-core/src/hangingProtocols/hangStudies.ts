import { DicomMetadataStore } from '@ohif/core';
import { currentStudyUid, matchOf, onStudiesChanged, openStudyUids } from '../overlays/useStudyRelation';
import { chooseVolumeSeries, isVolumeProtocol, VOLUME_SERIES } from '../toolbar/volumeTools';
import { studyIndex } from './common';
import hpCurrent from './hpCurrent';

/**
 * Which studies may be hung without the reader asking: the one being read and,
 * in a comparison slot, a confirmed prior. Every arrangement goes through the
 * engine's hanging protocol service, so the rule is applied there.
 */
const WRAPPED = Symbol('leniewer.hangStudies');

/** Series the reader put in a pane; these stay, whatever they turn out to be. */
const placed = new Set<string>();
/** Series taken out of a pane, which the engine would bring back from memory. */
const evicted = new Set<string>();

/** The study being read first, though it did not come: then its place stays empty. */
function studiesToHang(displaySetService: any): any[] {
  const open = openStudyUids(displaySetService).map(uid => DicomMetadataStore.getStudy(uid)).filter(Boolean);
  const uid = currentStudyUid();
  return !uid || open[0]?.StudyInstanceUID === uid ? open : [{ StudyInstanceUID: uid, series: [], ModalitiesInStudy: [] }, ...open];
}

const volumeRule = { attribute: VOLUME_SERIES, required: true, constraint: { equals: { value: true } } };

/** The engine's own arrangements choose among all open studies. Volume views take the reader's series, others the study being read. */
function bindProtocol(protocol: any, volume: boolean) {
  const bind = (selector: any) =>
    volume
      ? { ...selector, seriesMatchingRules: [...(selector.seriesMatchingRules ?? []), volumeRule] }
      : { ...selector, studyMatchingRules: [...(selector.studyMatchingRules ?? []), studyIndex(0)] };
  return {
    ...protocol,
    [WRAPPED]: true,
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
        : bindProtocol(protocol, volume);
    service.protocols.set(id, bound);
  }
}

export function installStudyHanging({ servicesManager }: any): () => void {
  const { hangingProtocolService: service, viewportGridService, displaySetService } = servicesManager.services;
  placed.clear();
  evicted.clear();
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
      // Studies opened since the last arrangement count too.
      const active: any[] = displaySetService.getActiveDisplaySets();
      const known = (this.displaySets ?? []).filter((d: any) => active.includes(d));
      this.displaySets = [...known, ...active.filter(d => !known.includes(d))];
      const studies = studiesToHang(displaySetService);
      if (studies.length) {
        this.studies = studies;
        this.activeStudy = studies[0];
      }
      const map = options?.displaySetSelectorMap;
      const kept = map && Object.fromEntries(Object.entries(map).filter(([, uids]) => !(uids as string[]).some(uid => evicted.has(uid))));
      return setProtocol.call(this, protocolId, map ? { ...options, displaySetSelectorMap: kept } : options, ...rest);
    };

    const place = viewportGridService.setDisplaySetsForViewports;
    viewportGridService.setDisplaySetsForViewports = function (this: unknown, updates: any[], ...rest: unknown[]) {
      updates?.forEach(u => u?.displaySetInstanceUIDs?.forEach((uid: string) => (placed.add(uid), evicted.delete(uid))));
      return place.call(this, updates, ...rest);
    };
  }

  // Images may say what the first ones did not: then a study hung as a prior leaves its slot.
  const evict = () => {
    const updates: any[] = [];
    viewportGridService.getState().viewports?.forEach((vp: any, viewportId: string) => {
      const uid = vp?.displaySetInstanceUIDs?.[0];
      const study = uid && !placed.has(uid) && displaySetService.getDisplaySetByUID(uid)?.StudyInstanceUID;
      if (!study || ['current', 'prior', 'unknown'].includes(matchOf(displaySetService, study).relation)) return;
      evicted.add(uid);
      updates.push({ viewportId, displaySetInstanceUIDs: [] });
    });
    if (updates.length) viewportGridService.setDisplaySetsForViewports(updates);
  };
  return onStudiesChanged(displaySetService, evict);
}

/** The reader chose this series for a volume view. */
export const markPlaced = (uid: string) => void placed.add(uid);

/** After a study came late: gives it the slot that was waiting for it, and leaves the other panes as they are. */
export function fillEmptySlots(servicesManager: any) {
  const { hangingProtocolService: service, viewportGridService, displaySetService } = servicesManager.services;
  const { viewports, isHangingProtocolLayout } = viewportGridService.getState();
  const panes: any[] = [...(viewports?.values() ?? [])];
  const full = panes.filter(v => v.displaySetInstanceUIDs?.length);
  if (!isHangingProtocolLayout || full.length === panes.length) return;
  // Nothing on screen yet: arrange everything afresh.
  if (!full.length) return void service.run({ displaySets: [...displaySetService.getActiveDisplaySets()] });
  const { protocolId, stageIndex, activeStudyUID } = service.getState();
  if (isVolumeProtocol(service, protocolId)) return;
  const displaySetSelectorMap: Record<string, string[]> = {};
  full.forEach(v => {
    const slot = v.displaySetOptions?.[0];
    if (slot?.id) displaySetSelectorMap[`${activeStudyUID}:${slot.id}:${slot.matchedDisplaySetsIndex || 0}`] = v.displaySetInstanceUIDs;
  });
  service.setProtocol(protocolId, { stageIndex, displaySetSelectorMap });
}
