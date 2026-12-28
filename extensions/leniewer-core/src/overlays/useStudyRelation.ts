import { useEffect, useReducer } from 'react';
import { DicomMetadataStore } from '@ohif/core';
import { matchOpen, StudyMatch } from '../worklist/patientMatch';

/** The engine takes both spellings. */
const addressValues = (...names: string[]) => {
  const params = new URLSearchParams(window.location.search);
  return names.flatMap(n => params.getAll(n));
};

/** The studies asked for, in the order of the address. */
export const addressStudyUids = (): string[] =>
  addressValues('StudyInstanceUIDs', 'studyInstanceUIDs')
    .flatMap(v => v.split(','))
    .filter(Boolean);

/** The study being read: the first one in the address. */
export const currentStudyUid = (): string | undefined => addressStudyUids()[0];

/** Open studies, those in the address first and in its order. */
export function openStudyUids(displaySetService: any): string[] {
  const open = new Set<string>(displaySetService.getActiveDisplaySets().map((ds: any) => ds.StudyInstanceUID).filter(Boolean));
  return [...new Set([...addressStudyUids().filter(uid => open.has(uid)), ...open])];
}

/** A study as the engine holds it, or undefined while none of it is open. */
export const openStudy = (displaySetService: any, uid?: string): any =>
  uid && displaySetService.getActiveDisplaySets().some((ds: any) => ds.StudyInstanceUID === uid) ? DicomMetadataStore.getStudy(uid) : undefined;

/** What an open study is to the one being read: the one answer for every place on this screen. */
export function matchOf(displaySetService: any, uid: string): StudyMatch {
  const currentUid = currentStudyUid();
  return matchOpen(currentUid, openStudy(displaySetService, currentUid), openStudy(displaySetService, uid) ?? { StudyInstanceUID: uid, series: [] });
}

/** Calls back whenever studies or series come or go. */
export function onStudiesChanged(displaySetService: any, listener: () => void): () => void {
  const E = displaySetService.EVENTS;
  const subs = [E.DISPLAY_SETS_ADDED, E.DISPLAY_SETS_CHANGED, E.DISPLAY_SETS_REMOVED].map(ev => displaySetService.subscribe(ev, listener));
  return () => subs.forEach(s => s.unsubscribe());
}

/** Draws again as studies arrive. */
export function useOpenStudies(displaySetService: any) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    redraw();
    return onStudiesChanged(displaySetService, redraw);
  }, [displaySetService]);
}

/** Undefined while the study being read is the only one open. */
export function useStudyMatch(servicesManager: any, instance: any): StudyMatch | undefined {
  const { displaySetService } = servicesManager.services;
  useOpenStudies(displaySetService);
  const uid = instance?.StudyInstanceUID;
  if (!uid) return undefined;
  const match = matchOf(displaySetService, uid);
  return match.relation !== 'current' || openStudyUids(displaySetService).length > 1 ? match : undefined;
}
