import { useEffect, useSyncExternalStore } from 'react';
import { openStudy, currentStudyUid, useOpenStudies } from '../overlays/useStudyRelation';
import { searchSameId, WorklistStudy } from './archiveSearch';
import { ArchiveCheck, recordsOf } from './patientMatch';

/** What the archive holds under the ID of the study being read; one search, used by the series list and the empty slots. */
type Found = { uid?: string; check: ArchiveCheck; studies: WorklistStudy[] };

let found: Found = { check: 'searching', studies: [] };
const listeners = new Set<() => void>();
const set = (next: Found) => {
  found = next;
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const sameIdStudies = (): Found => found;
export const useSameIdStudies = (): Found => useSyncExternalStore(subscribe, () => found);

/** Searches once the study being read has arrived, whether the series list is on the screen or not. One of it on a screen. */
export function SameIdSearch({ servicesManager, extensionManager }: any): null {
  const dataSource = extensionManager.getActiveDataSource()?.[0];
  const { displaySetService } = servicesManager.services;
  useOpenStudies(displaySetService);
  const uid = currentStudyUid();
  const current = openStudy(displaySetService, uid);
  const id = current && recordsOf(current)[0]?.mrn;
  const arrived = !!current;
  useEffect(() => {
    set({ uid, check: 'searching', studies: [] });
    if (!uid || !arrived || !dataSource) return undefined;
    let live = true;
    searchSameId(dataSource, uid, id).then(
      studies => live && set({ uid, check: 'done', studies }),
      () => live && set({ uid, check: 'failed', studies: [] })
    );
    return () => void (live = false);
  }, [uid, arrived, id, dataSource]);
  return null;
}
