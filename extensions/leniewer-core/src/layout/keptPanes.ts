import { breastLaterality, breastView, xrayView } from '../hangingProtocols/attributes';
import { currentStudyUid, matchOf } from '../overlays/useStudyRelation';
import { cross, Vec } from '../scroll/places';
import { needsCheck } from '../worklist/patientMatch';
import { Candidate, partnerSeries } from './partnerSeries';

/** An empty pane that "Current beside prior" keeps for one study carries it as `leniewerStudy`. One rule fills it and finds its words. */

const number = (v: unknown) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : undefined);

function describe(ds: any): Candidate {
  const i = ds.instances?.[0] ?? ds.instance ?? {};
  const o = Array.from(i.ImageOrientationPatient ?? [], Number);
  return {
    uid: ds.displaySetInstanceUID,
    modality: ds.Modality,
    view: ds.Modality === 'MG' ? [breastLaterality(ds), breastView(ds)].filter(Boolean).join(' ') : { PA: 'front', AP: 'front', LAT: 'side' }[xrayView(ds) ?? ''],
    body: ['CR', 'DX'].includes(ds.Modality) ? i.BodyPartExamined : undefined,
    normal: o.length === 6 && o.every(Number.isFinite) ? cross(o.slice(0, 3) as Vec, o.slice(3) as Vec) : undefined,
    description: ds.SeriesDescription,
    thickness: number(i.SliceThickness),
    images: ds.isOverlayDisplaySet || ds.leniewerItem ? 0 : Number(ds.numImageFrames) || 0,
  };
}

export const panesOf = (services: any) => [...(services.viewportGridService.getState().viewports?.values() ?? [])] as any[];
const seriesOf = (services: any, uid?: string): any[] => services.displaySetService.getActiveDisplaySets().filter((d: any) => d.StudyInstanceUID === uid);

/** The series of the current study that the reader looks at. */
export function leftSeries(services: any): Candidate | undefined {
  const panes = panesOf(services);
  const active = panes.find(v => v.viewportId === services.viewportGridService.getActiveViewportId());
  const mine = seriesOf(services, currentStudyUid()).map(describe).filter(c => c.images);
  return (
    mine.find(c => c.uid === active?.displaySetInstanceUIDs?.[0]) ??
    mine.find(c => panes.some(v => v.displaySetInstanceUIDs?.[0] === c.uid)) ??
    [...mine].sort((a, b) => Number(a.modality === 'PT') - Number(b.modality === 'PT') || b.images - a.images)[0]
  );
}

/** The series of a study that goes beside the one the reader looks at. */
export function partnerIn(services: any, studyUid: string, left = leftSeries(services)): string | undefined {
  return left && partnerSeries(left, seriesOf(services, studyUid).map(describe));
}

/** Puts the partner into the panes kept for this study, which has just come. */
export function fillKept(services: any, studyUid: string) {
  if (matchOf(services.displaySetService, studyUid).relation !== 'prior') return;
  const partner = partnerIn(services, studyUid);
  const kept = panesOf(services).filter(v => !v.displaySetInstanceUIDs?.length && v.displaySetOptions?.[0]?.leniewerStudy === studyUid);
  if (!partner || !kept.length) return;
  services.viewportGridService.setDisplaySetsForViewports(kept.map(v => ({ viewportId: v.viewportId, displaySetInstanceUIDs: [partner], displaySetOptions: [{ id: 'priorDisplaySetId' }] })));
}

/** What a pane kept for a study that is open says. */
export function keptWords(services: any, studyUid: string): string | undefined {
  if (!seriesOf(services, studyUid).length) return undefined;
  if (needsCheck(matchOf(services.displaySetService, studyUid).relation)) return 'Not shown: patient not confirmed as the same';
  if (matchOf(services.displaySetService, studyUid).relation !== 'prior') return 'Not shown: not an earlier study';
  return partnerIn(services, studyUid) ? 'The prior is open in the series list' : 'No matching series in prior';
}
