import { useEffect, useReducer } from 'react';
import { StudyRelation, studyRelation } from '../worklist/patientMatch';

/** The study being read: the first one in the address. */
export const currentStudyUid = (): string | undefined =>
  new URLSearchParams(window.location.search).get('StudyInstanceUIDs')?.split(',')[0] || undefined;

const instanceOf = (ds: any) => ds?.instances?.[0] ?? ds?.instance;

/** The one place that decides between Current, Prior and Different patient on screen. */
export function relationTo(displaySetService: any, instance: any, currentUid = currentStudyUid()): StudyRelation {
  const current = displaySetService.getActiveDisplaySets().find((ds: any) => ds.StudyInstanceUID === currentUid);
  return studyRelation(currentUid, instanceOf(current), instance);
}

/** Follows the studies as they arrive. Undefined while only one study is open. */
export function useStudyRelation(servicesManager: any, instance: any): StudyRelation | undefined {
  const { displaySetService } = servicesManager.services;
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const E = displaySetService.EVENTS;
    const subs = [E.DISPLAY_SETS_ADDED, E.DISPLAY_SETS_CHANGED, E.DISPLAY_SETS_REMOVED].map(ev => displaySetService.subscribe(ev, redraw));
    redraw();
    return () => subs.forEach(s => s.unsubscribe());
  }, [displaySetService]);
  if (!instance?.StudyInstanceUID) return undefined;
  const studies = new Set(displaySetService.getActiveDisplaySets().map((ds: any) => ds.StudyInstanceUID));
  return studies.size > 1 ? relationTo(displaySetService, instance) : undefined;
}
