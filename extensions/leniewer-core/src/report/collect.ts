import { metaData } from '@cornerstonejs/core';
import { DicomMetadataStore } from '@ohif/core';
import { Finding, readFindings } from '../findings/findings';
import { imageName, isLocal } from '../keyImages/frames';
import { keyImageStore } from '../keyImages/keyImageStore';
import { LeftOutReason } from './status';

/** A key image as it appears in the report. */
export interface ReportImage {
  imageId: string;
  seriesInstanceUid: string;
  sopInstanceUid: string;
  sopClassUid?: string;
  frameNumber?: number;
  where: string;
}

export type LeftOut = Pick<Finding, 'relation' | 'studyDate'> & { reason: LeftOutReason } & ({ what: 'finding'; item: Finding } | { what: 'keyImage'; item: ReportImage });

export type ReportContents = { measurements: Finding[]; keyImages: ReportImage[]; leftOut: LeftOut[] };

function whyLeftOut(f: Finding, studyUid: string): LeftOutReason | undefined {
  if (f.studyUid !== studyUid) return 'otherStudy';
  if (!f.visible) return 'hidden';
  if (!f.sopInstanceUid) return 'plane';
  if (!f.values.length && !f.label) return 'noValue';
  if (!f.sopClassUid) return 'noDetails';
  return undefined;
}

/** What the report of a study holds, and what it leaves out and why. The same for saving, printing and showing. */
export function reportContents(services: any, studyUid: string): ReportContents {
  const contents: ReportContents = { measurements: [], keyImages: [], leftOut: [] };
  for (const item of readFindings(services)) {
    const reason = whyLeftOut(item, studyUid);
    if (reason) contents.leftOut.push({ what: 'finding', item, reason, relation: item.relation, studyDate: item.studyDate });
    else contents.measurements.push(item);
  }
  for (const item of collectKeyImages(studyUid)) {
    if (item.sopClassUid) contents.keyImages.push(item);
    else contents.leftOut.push({ what: 'keyImage', item, reason: 'noDetails', relation: 'current', studyDate: '' });
  }
  return contents;
}

function collectKeyImages(studyUid: string): ReportImage[] {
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
