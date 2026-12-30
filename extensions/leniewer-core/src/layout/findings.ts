import { useCallback, useEffect, useState } from 'react';
import { matchOf, onStudiesChanged } from '../overlays/useStudyRelation';
import { imagePosition } from './imagePosition';
import { StudyRelation } from '../worklist/patientMatch';

export type Finding = {
  uid: string;
  label: string;
  tool: string;
  values: string[];
  /** Position of its image in the series, from 1, as in the pane's corner. */
  image?: number;
  displaySetUid?: string;
  seriesName: string;
  studyUid: string;
  studyDate: string;
  relation: StudyRelation;
  visible: boolean;
};

const TOOL_NAMES: Record<string, string> = {
  Length: 'Length',
  Bidirectional: 'Long/short axis',
  Angle: 'Angle',
  CobbAngle: 'Cobb angle',
  EllipticalROI: 'Ellipse',
  RectangleROI: 'Rectangle',
  CircleROI: 'Circle',
  PlanarFreehandROI: 'Freehand',
  Probe: 'Probe',
  ArrowAnnotate: 'Arrow',
  SplineROI: 'Spline',
  LivewireContour: 'Livewire',
  UltrasoundDirectionalTool: 'US direction',
};

/** Every measurement and annotation on the open studies: the current study first, then by study. */
export function useFindings(servicesManager: any): Finding[] {
  const { measurementService, displaySetService } = servicesManager.services;
  const read = useCallback((): Finding[] => {
    const list = (measurementService.getMeasurements?.() ?? []).map((m: any): Finding => {
      const ds = m.displaySetInstanceUID ? displaySetService.getDisplaySetByUID(m.displaySetInstanceUID) : null;
      const studyUid = m.referenceStudyUID ?? ds?.StudyInstanceUID ?? '';
      return {
        uid: m.uid,
        label: m.label || '',
        tool: TOOL_NAMES[m.toolName] ?? m.toolName ?? 'Annotation',
        values: (m.displayText?.primary ?? []).filter(Boolean),
        image: imagePosition(ds?.instances, m.SOPInstanceUID, m.frameNumber),
        displaySetUid: m.displaySetInstanceUID,
        seriesName: [ds?.Modality ?? m.modality, ds?.SeriesDescription].filter(Boolean).join(' ') || 'Series',
        studyUid,
        studyDate: ds?.instances?.[0]?.StudyDate ?? ds?.StudyDate ?? '',
        relation: studyUid ? matchOf(displaySetService, studyUid).relation : 'current',
        visible: m.isVisible !== false,
      };
    });
    return list.sort((a, b) => Number(a.relation !== 'current') - Number(b.relation !== 'current'));
  }, [measurementService, displaySetService]);

  const [list, setList] = useState<Finding[]>(read);
  useEffect(() => {
    const update = () => setList(read());
    const E = measurementService.EVENTS;
    const subs = [E.MEASUREMENT_ADDED, E.RAW_MEASUREMENT_ADDED, E.MEASUREMENT_UPDATED, E.MEASUREMENT_REMOVED, E.MEASUREMENTS_CLEARED]
      .filter(Boolean)
      .map(ev => measurementService.subscribe(ev, update));
    const stopStudies = onStudiesChanged(displaySetService, update);
    update();
    return () => {
      stopStudies();
      subs.forEach(s => s.unsubscribe());
    };
  }, [measurementService, displaySetService, read]);
  return list;
}
