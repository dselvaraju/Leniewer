import { breastLaterality, breastView, xrayView } from '../hangingProtocols/attributes';
import { arrangeAfresh } from '../hangingProtocols/hangStudies';
import { currentStudyUid, matchOf, openStudy, openStudyUids } from '../overlays/useStudyRelation';
import { cross, Vec } from '../scroll/places';
import { isVolumeProtocol } from '../toolbar/volumeTools';
import { day } from '../ui/dates';
import { emptySlotText, firstInstances, holdsTwoPeople, matchRecords, modalitiesOf, needsCheck, rankPriors, recordsOf, studyOrder } from '../worklist/patientMatch';
import { openFromArchive, openingWords } from '../worklist/openPrior';
import { sameIdStudies } from '../worklist/sameIdStudies';
import { Candidate, partnerSeries } from './partnerSeries';

const PROTOCOL = '@leniewer/hp-current-prior';
/** Mammograms and MR have steps of their own for it, with more than two panes. */
const OWN_STEP = /current vs prior/i;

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

export type CurrentPrior = { /** Why it can't be had. */ off?: string; hint: string; on: boolean };

/** The prior to compare with: of those open, else of those in the archive. Only one of the same, confirmed patient. */
type Prior = { uid: string; isOpen: boolean; hint: string };
function findPrior({ displaySetService }: any): Prior | { off: string } {
  const study = openStudy(displaySetService, currentStudyUid());
  const records = recordsOf(study);
  const openUids = openStudyUids(displaySetService);
  const archive = sameIdStudies();
  const mixed = holdsTwoPeople(records);
  const hintOf = (date?: string, gap?: string) => [day(date), gap].filter(Boolean).join(' · ');
  if (study && !mixed) {
    const listed = archive.studies.filter(o => !openUids.includes(o.studyInstanceUid)).map(o => ({ ...o, match: matchRecords(records, [o.study]) }));
    const modalities = [...new Set(displaySetService.getActiveDisplaySets().filter((d: any) => d.StudyInstanceUID === study.StudyInstanceUID).map((d: any) => d.Modality))].join('\\');
    const open = openUids.map(uid => {
      const theirs = openStudy(displaySetService, uid);
      const [first] = firstInstances(theirs);
      return { studyInstanceUid: uid, date: first?.StudyDate, time: first?.StudyTime, modalities: modalitiesOf(theirs), match: matchOf(displaySetService, uid) };
    });
    // Open or not: an older prior that happens to be open does not stand for a newer one. Of equals, the open one.
    const [best] = rankPriors({ modalities } as any, [...open, ...listed] as any[], o => o.match?.relation ?? 'unknown');
    if (best && !needsCheck(best.match.relation)) return { uid: best.studyInstanceUid, isOpen: openUids.includes(best.studyInstanceUid), hint: hintOf(best.date, best.match.gap) };
  }
  const open = openUids.map(uid => matchOf(displaySetService, uid).relation);
  const listed = archive.studies.filter(o => !openUids.includes(o.studyInstanceUid)).flatMap(o => matchRecords(records, [o.study])?.relation ?? []);
  return { off: study ? emptySlotText({ open, listed, archive: archive.check, mixed }) : 'Current study not loaded' };
}

const panesOf = (services: any) => [...(services.viewportGridService.getState().viewports?.values() ?? [])] as any[];
const studyOf = (services: any, pane: any) => {
  const uid = pane?.displaySetInstanceUIDs?.[0]; // the engine throws without one
  return uid && services.displaySetService.getDisplaySetByUID(uid)?.StudyInstanceUID;
};

/** Two panes, the current study in the left one and the prior, or its empty place, in the right one; or the step that an arrangement has for it. */
function isShown(services: any, priorUid: string) {
  const { protocol, stageIndex } = services.hangingProtocolService.getActiveProtocol() ?? {};
  if (services.viewportGridService.getState().isHangingProtocolLayout && OWN_STEP.test(protocol?.stages?.[stageIndex]?.name ?? '')) return panesOf(services).some(p => studyOf(services, p) === priorUid);
  const [left, right, ...more] = panesOf(services);
  if (!right || more.length || studyOf(services, left) !== currentStudyUid()) return false;
  const uid = studyOf(services, right);
  return uid ? uid === priorUid : right.displaySetOptions?.[0]?.id === 'priorDisplaySetId';
}

export function currentPrior(services: any): CurrentPrior {
  const prior = findPrior(services);
  if ('off' in prior) return { off: prior.off, hint: '', on: false };
  return { hint: openingWords(prior.uid) ?? prior.hint, on: prior.isOpen && isShown(services, prior.uid) };
}

/** `study`: the one that the right pane is kept for. */
function layOut(services: any, uids: (string | undefined)[], study?: string) {
  const { viewportGridService: grid, hangingProtocolService } = services;
  // Out of the planes first: their panes can't hold a stack.
  if (isVolumeProtocol(hangingProtocolService, hangingProtocolService.getState().protocolId)) hangingProtocolService.setProtocol(PROTOCOL);
  const slots = ['currentDisplaySetId', 'priorDisplaySetId'];
  grid.setLayout({
    numRows: 1,
    numCols: uids.length,
    layoutType: 'grid',
    activeViewportId: 'leniewer-current',
    isHangingProtocolLayout: false,
    findOrCreateViewport: (i: number) => ({
      displaySetInstanceUIDs: uids[i] ? [uids[i]] : [],
      displaySetOptions: [{ id: slots[i], ...(i && study ? { leniewerStudy: study } : {}) }],
      viewportOptions: { viewportId: ['leniewer-current', 'leniewer-prior'][i], viewportType: 'stack', toolGroupId: 'default', allowUnmatchedView: true },
    }),
  });
}

const seriesOf = (services: any, uid?: string): any[] => services.displaySetService.getActiveDisplaySets().filter((d: any) => d.StudyInstanceUID === uid);

/** The series of the current study that the reader looks at. */
function leftSeries(services: any): Candidate | undefined {
  const panes = panesOf(services);
  const active = panes.find(v => v.viewportId === services.viewportGridService.getActiveViewportId());
  const mine = seriesOf(services, currentStudyUid()).map(describe).filter(c => c.images);
  return (
    mine.find(c => c.uid === active?.displaySetInstanceUIDs?.[0]) ??
    mine.find(c => panes.some(v => v.displaySetInstanceUIDs?.[0] === c.uid)) ??
    [...mine].sort((a, b) => Number(a.modality === 'PT') - Number(b.modality === 'PT') || b.images - a.images)[0]
  );
}

/** Hangs the current study beside its newest prior, or takes the prior away again. */
export async function toggleCurrentPrior(managers: any) {
  const { services } = managers.servicesManager;
  const prior = findPrior(services);
  if ('off' in prior) return;
  if (!prior.isOpen || !isShown(services, prior.uid)) return hang(managers, prior);
  const left = leftSeries(services);
  if (left) layOut(services, [left.uid]);
}

async function hang(managers: any, prior: Prior): Promise<void> {
  const { services } = managers.servicesManager;
  const { displaySetService, viewportGridService, hangingProtocolService } = services;
  const study = currentStudyUid();
  let left = leftSeries(services);
  if (!left) return;
  if (!prior.isOpen) {
    layOut(services, [left.uid, undefined], prior.uid);
    if (!(await openFromArchive(managers, prior.uid)) || currentStudyUid() !== study) return;
    // The reader went on to something else meanwhile: that stays.
    if (!isShown(services, prior.uid)) return;
    left = leftSeries(services) ?? left;
    // The list of the archive said that it is the same patient. Its images decide.
    if (needsCheck(matchOf(displaySetService, prior.uid).relation)) {
      layOut(services, [left.uid, undefined]);
      // The next one then, if there is one: this one no longer counts as a prior.
      const next = findPrior(services);
      return 'off' in next || next.uid === prior.uid ? undefined : hang(managers, next);
    }
  }
  const partner = partnerSeries(left, seriesOf(services, prior.uid).map(describe));
  const studies = openStudyUids(displaySetService).map(uid => openStudy(displaySetService, uid));
  // Their step compares with the prior that comes first for an arrangement, which may be another one.
  if (partner && ['MG', 'MR'].includes(left.modality ?? '') && studyOrder(openStudy(displaySetService, prior.uid), studies) === 1) {
    // Which steps can be filled is worked out anew: the prior may have come just now.
    arrangeAfresh(managers.servicesManager);
    const { protocol, stageIndex } = hangingProtocolService.getActiveProtocol();
    const view = left.modality === 'MG' ? left.view?.split(' ').at(-1) : undefined;
    const step = protocol?.stages?.findIndex((s: any) => OWN_STEP.test(s.name) && (!view || s.name.startsWith(view)) && s.status === 'enabled') ?? -1;
    if (step >= 0) return step === stageIndex ? undefined : hangingProtocolService.setProtocol(protocol.id, { stageIndex: step });
    return layOut(services, [left.uid, partner]);
  }
  const [leftPane, rightPane] = panesOf(services);
  if (!prior.isOpen && rightPane && leftPane.displaySetInstanceUIDs[0] === left.uid) {
    // The left pane stays as the reader has it.
    if (partner !== rightPane.displaySetInstanceUIDs[0]) viewportGridService.setDisplaySetsForViewports([{ viewportId: rightPane.viewportId, displaySetInstanceUIDs: partner ? [partner] : [], displaySetOptions: [{ id: 'priorDisplaySetId' }] }]);
    return;
  }
  layOut(services, [left.uid, partner]);
}
