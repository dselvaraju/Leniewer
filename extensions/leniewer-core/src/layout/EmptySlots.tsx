import React, { useEffect, useState } from 'react';
import { currentStudyUid, matchOf, onGridChanged, openStudy, openStudyUids, useOpenStudies } from '../overlays/useStudyRelation';
import { emptySlotText, holdsTwoPeople, matchRecords, recordsOf } from '../worklist/patientMatch';
import { isVolumeProtocol, UNEVEN_VOLUME } from '../toolbar/volumeTools';
import { keptWords } from './keptPanes';
import { outcomeOf, useStudyLoads } from '../errors/studyLoad';
import { openingWords } from '../worklist/openPrior';
import { useSameIdStudies } from '../worklist/sameIdStudies';

/**
 * Labels for hanging-protocol slots that no series filled, the way cleared
 * workstations do ("No R CC", "No prior L MLO", "No prior found"), so an empty pane reads as a
 * missing view or study rather than a viewer fault. Drawn over the viewport grid;
 * pointer events pass through so a series can still be dropped there.
 */
const VIEW = /^([RL])(CC|MLO|ML|LM|XCCL|SPOT)?(Prior)?$/;

/** The words for a slot of the study being read, or undefined for a comparison slot. */
export function currentSlotLabel(selectorId: string | undefined, currentOpen: boolean): string | undefined {
  if (/prior(DisplaySetId)?$/i.test(selectorId ?? '')) return undefined;
  if (!currentOpen) return 'Current study not loaded';
  const m = selectorId?.match(VIEW);
  return m?.[2] ? `No ${m[1]} ${m[2]}` : NOT_MATCHED;
}

const NOT_MATCHED = 'No matching series';

/** "R CC" for a mammogram slot. */
const viewOf = (selectorId?: string) => {
  const m = selectorId?.match(VIEW);
  return m?.[2] ? `${m[1]} ${m[2]}` : undefined;
};

type Slot = { id: string; x: number; y: number; w: number; h: number; selectorId?: string; /** The study this pane was kept for. */ study?: string };

export function EmptySlots({ servicesManager }) {
  const { viewportGridService, hangingProtocolService, displaySetService } = servicesManager.services;
  useOpenStudies(displaySetService);
  const archive = useSameIdStudies();
  useStudyLoads();
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    const read = () => {
      const state = viewportGridService.getState();
      const stage = state?.isHangingProtocolLayout ? hangingProtocolService.getActiveProtocol?.()?.stage : undefined;
      const out: Slot[] = [];
      let i = 0;
      state.viewports?.forEach((vp, id) => {
        const empty = !(vp?.displaySetInstanceUIDs ?? []).length;
        // In a layout the reader chose, a pane still knows the slot that it was filled for.
        const selectorId = vp?.displaySetOptions?.[0]?.id ?? stage?.viewports?.[i]?.displaySets?.[0]?.id;
        if (empty && selectorId) {
          out.push({
            id,
            x: vp.x ?? 0,
            y: vp.y ?? 0,
            w: vp.width ?? 1,
            h: vp.height ?? 1,
            selectorId,
            study: vp?.displaySetOptions?.[0]?.leniewerStudy,
          });
        }
        i++;
      });
      setSlots(out);
    };
    read();
    const stopGrid = onGridChanged(viewportGridService, read);
    const sub = hangingProtocolService.subscribe(hangingProtocolService.EVENTS.PROTOCOL_CHANGED, read);
    return () => {
      stopGrid();
      sub.unsubscribe();
    };
  }, [viewportGridService, hangingProtocolService]);

  if (!slots.length) return null;
  const current = openStudy(displaySetService, currentStudyUid());
  const openUids = openStudyUids(displaySetService);
  const records = recordsOf(current);
  const open = openUids.map(uid => matchOf(displaySetService, uid).relation);
  const notOpen = archive.studies
    .filter(o => !openUids.includes(o.studyInstanceUid))
    .flatMap(o => (matchRecords(records, [o.study]) ? [{ uid: o.studyInstanceUid, relation: matchRecords(records, [o.study])!.relation }] : []));
  const listed = notOpen.map(o => o.relation);
  // A prior that was asked for and is not whole. One of the archive only while none is open.
  const openPriors = openUids.filter((_, i) => open[i] === 'prior');
  const priors = openPriors.length ? openPriors : notOpen.filter(o => o.relation === 'prior').map(o => o.uid);
  const asked = holdsTwoPeople(records) ? undefined : priors.map(openingWords).find(Boolean);
  // Planes asked for by a link, of a study that can't be a volume: say why they stay empty.
  const { protocolId } = hangingProtocolService.getState();
  const uneven = isVolumeProtocol(hangingProtocolService, protocolId) && displaySetService.getActiveDisplaySets().some((ds: any) => ds.unevenSlices);
  const reason = (text: string) => (uneven && text === NOT_MATCHED ? UNEVEN_VOLUME : text);
  const ownSlotLabel = (id?: string) => {
    const own = currentSlotLabel(id, !!current || !currentStudyUid());
    // What failed may be just what this pane is for.
    return own && current && outcomeOf(currentStudyUid()!) === 'incomplete' ? 'Part of this study could not be loaded' : own;
  };
  const label = (id?: string, study?: string) =>
    reason(ownSlotLabel(id) ?? (current ? (study && (openingWords(study) ?? keptWords(servicesManager.services, study))) ?? asked ?? emptySlotText({ view: viewOf(id), open, listed, archive: archive.check, mixed: holdsTwoPeople(records) }) : 'Current study not loaded'));
  // Grid positions are fractions of the grid (0–1); some versions use percent.
  const pct = (v: number) => (v > 1 ? v : v * 100);
  return (
    <div className="lw-empty-slots" aria-hidden="false">
      {slots.map(s => (
        <div
          key={s.id}
          className="lw-empty-slot"
          data-cy="lw-empty-slot"
          style={{ left: `${pct(s.x)}%`, top: `${pct(s.y)}%`, width: `${pct(s.w)}%`, height: `${pct(s.h)}%` }}
        >
          <span>{label(s.selectorId, s.study)}</span>
        </div>
      ))}
    </div>
  );
}
