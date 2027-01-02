import { useEffect, useReducer } from 'react';
import { metaData } from '@cornerstonejs/core';
import { DicomMetadataStore } from '@ohif/core';
import { frameOf, imageName, manyFrames, placeOf } from '../keyImages/frames';
import { matchOf, onStudiesChanged } from '../overlays/useStudyRelation';
import { day } from '../ui/dates';
import { RELATION_LABEL, StudyRelation } from '../worklist/patientMatch';
import { middleOf, placeOnPicture } from './place';
import { toolLabel, valueLines } from './toolValues';

/** A measurement or annotation, as every list, the report and the print give it. */
export type Finding = {
  uid: string;
  /** The reader's words, if any. */
  label: string;
  tool: string;
  /** The lines drawn on the image. */
  values: string[];
  /** Position of its image in the series, from 1, as in the pane's corner. */
  image?: number;
  /** "Se 2 · Im 45", as stored with the images. */
  where: string;
  seriesName: string;
  studyUid: string;
  studyDate: string;
  relation: StudyRelation;
  visible: boolean;
  seriesInstanceUid: string;
  /** Not there for one drawn on a plane. */
  sopInstanceUid?: string;
  sopClassUid?: string;
  /** Its image as the engine names it, where that is among the open series. */
  imageId?: string;
  /** Its middle on a square picture of the whole image, as parts of the side. Not there where it is not known. */
  mark?: [number, number];
  /** Only for a file of many frames, which would otherwise be meant as a whole. */
  frameNumber?: number;
};

const oneLine = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();

/** Every measurement and annotation on the open studies, those of the current study first. */
export function readFindings({ measurementService, displaySetService }: any): Finding[] {
  const relations = new Map<string, StudyRelation>();
  const relationOf = (uid: string) => {
    if (!relations.has(uid)) relations.set(uid, matchOf(displaySetService, uid).relation);
    return relations.get(uid)!;
  };
  const sets = displaySetService.getActiveDisplaySets();
  const list = (measurementService.getMeasurements?.() ?? []).map((m: any): Finding => {
    const own = m.displaySetInstanceUID ? displaySetService.getDisplaySetByUID(m.displaySetInstanceUID) : undefined;
    const studyUid = m.referenceStudyUID ?? own?.StudyInstanceUID ?? '';
    const instance: any = (m.SOPInstanceUID && DicomMetadataStore.getInstance(studyUid, m.referenceSeriesUID, m.SOPInstanceUID)) ?? {};
    const frame = manyFrames(instance) ? (frameOf(m.referencedImageId ?? '') ?? (Number(m.frameNumber) || 1)) : undefined;
    const place = m.SOPInstanceUID ? placeOf([own, ...sets].filter(Boolean), m.referenceSeriesUID, m.SOPInstanceUID, frame) : undefined;
    const ds = place?.ds ?? own;
    return {
      uid: m.uid,
      label: oneLine(m.label),
      tool: toolLabel(m.toolName),
      values: valueLines(m),
      image: place && place.index + 1,
      where: [
        instance.SeriesNumber !== undefined && `Se ${instance.SeriesNumber}`,
        instance.InstanceNumber && imageName({ instanceNumber: instance.InstanceNumber, imageIndex: 0, frame }),
      ].filter(Boolean).join(' · '),
      seriesName: [ds?.Modality ?? m.modality, ds?.SeriesDescription].filter(Boolean).join(' ') || 'Series',
      studyUid,
      studyDate: instance.StudyDate ?? ds?.instances?.[0]?.StudyDate ?? ds?.StudyDate ?? '',
      relation: relationOf(studyUid),
      visible: m.isVisible !== false,
      seriesInstanceUid: m.referenceSeriesUID,
      sopInstanceUid: m.SOPInstanceUID,
      sopClassUid: instance.SOPClassUID,
      imageId: place?.imageId,
      mark: place && placeOnPicture(middleOf(m.toolName, m.points), metaData.get('imagePlaneModule', place.imageId)),
      ...(frame ? { frameNumber: frame } : {}),
    };
  });
  return list.sort((a, b) => Number(a.relation !== 'current') - Number(b.relation !== 'current'));
}

/** "Prior, 12 Mar 2026". */
export const studyHeading = (f: Finding) =>
  [f.studyUid ? RELATION_LABEL[f.relation] : 'Study not known', day(f.studyDate)].filter(Boolean).join(', ');

/** Draws again whenever a finding, or what is known of its study, changes. */
export function useFindingsChanged({ measurementService, displaySetService }: any) {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const E = measurementService.EVENTS;
    const subs = [E.MEASUREMENT_ADDED, E.RAW_MEASUREMENT_ADDED, E.MEASUREMENT_UPDATED, E.MEASUREMENT_REMOVED, E.MEASUREMENTS_CLEARED]
      .filter(Boolean)
      .map(ev => measurementService.subscribe(ev, redraw));
    const stopStudies = onStudiesChanged(displaySetService, redraw);
    redraw();
    return () => {
      stopStudies();
      subs.forEach(s => s.unsubscribe());
    };
  }, [measurementService, displaySetService]);
}

export function useFindings(servicesManager: any): Finding[] {
  useFindingsChanged(servicesManager.services);
  return readFindings(servicesManager.services);
}
