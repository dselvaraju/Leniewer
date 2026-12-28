import { metaData } from '@cornerstonejs/core';
import { imageName, isLocal, manyFrames } from '../keyImages/frames';
import { DicomMetadataStore } from '@ohif/core';
import { keyImageStore } from '../keyImages/keyImageStore';

/** One measurement as it appears in the report. */
export interface ReportFinding {
  uid: string;
  /** e.g. "Length", "Ellipse" */
  kind: string;
  /** Reader's label, if any. */
  label?: string;
  /** e.g. "23.4 mm" or "Area 120 mm² · Mean 42 HU" */
  value: string;
  /** e.g. "Se 2 · Im 45" */
  where: string;
  seriesInstanceUid: string;
  sopInstanceUid: string;
  sopClassUid?: string;
  frameNumber?: number;
}

/** A key image as it appears in the report. */
export interface ReportImage {
  imageId: string;
  seriesInstanceUid: string;
  sopInstanceUid: string;
  sopClassUid?: string;
  frameNumber?: number;
  where: string;
}

const KIND: Record<string, string> = {
  Length: 'Length',
  Bidirectional: 'Long / short axis',
  EllipticalROI: 'Ellipse',
  CircleROI: 'Circle',
  RectangleROI: 'Rectangle',
  PlanarFreehandROI: 'Freehand',
  SplineROI: 'Spline',
  LivewireContour: 'Livewire',
  Angle: 'Angle',
  CobbAngle: 'Cobb angle',
  ArrowAnnotate: 'Arrow',
  Probe: 'Probe',
};

const clean = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();

export function collectFindings(measurementService: any, studyUid: string): ReportFinding[] {
  const all = measurementService?.getMeasurements?.() ?? [];
  return all
    .filter((m: any) => m.referenceStudyUID === studyUid && m.isVisible !== false)
    .map((m: any) => {
      const inst: any = DicomMetadataStore.getInstance(studyUid, m.referenceSeriesUID, m.SOPInstanceUID) ?? {};
      const primary = (m.displayText?.primary ?? []).map(clean).filter(Boolean);
      const series = inst.SeriesNumber ?? m.metadata?.SeriesNumber;
      const where = [series !== undefined ? `Se ${series}` : '', inst.InstanceNumber ? imageName({ instanceNumber: inst.InstanceNumber, imageIndex: 0, ...(manyFrames(inst) ? { frame: Number(m.frameNumber) || 1 } : {}) }) : '']
        .filter(Boolean)
        .join(' · ');
      return {
        uid: m.uid,
        kind: KIND[m.toolName] ?? clean(m.toolName),
        label: clean(m.label) || undefined,
        value: primary.join(' · ') || clean(m.description) || clean(m.label),
        where,
        seriesInstanceUid: m.referenceSeriesUID,
        sopInstanceUid: m.SOPInstanceUID,
        sopClassUid: inst.SOPClassUID,
        // Without a number, a file of many frames would be meant as a whole.
        ...(manyFrames(inst) ? { frameNumber: Number(m.frameNumber) || 1 } : {}),
      };
    })
    .filter((f: ReportFinding) => f.sopInstanceUid && f.value);
}

export function collectKeyImages(studyUid: string): ReportImage[] {
  return keyImageStore.list([studyUid]).map(k => {
    const inst: any = DicomMetadataStore.getInstance(studyUid, k.seriesInstanceUid, k.sopInstanceUid) ?? {};
    return {
      // A file of this device that is not open now: its id may stand for another file.
      imageId: isLocal(k.imageId) && metaData.get('instance', k.imageId)?.SOPInstanceUID !== k.sopInstanceUid ? '' : k.imageId,
      seriesInstanceUid: k.seriesInstanceUid,
      sopInstanceUid: k.sopInstanceUid,
      sopClassUid: inst.SOPClassUID,
      ...(k.frame ? { frameNumber: k.frame } : {}),
      where: [
        k.modality,
        k.seriesNumber !== undefined ? `Se ${k.seriesNumber}` : '',
        imageName(k),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  });
}
