import { arrangeAfresh } from '../hangingProtocols/hangStudies';
import { currentStudyUid, matchOf, openStudy, openStudyUids } from '../overlays/useStudyRelation';
import { isVolumeProtocol } from '../toolbar/volumeTools';
import { day } from '../ui/dates';
import { emptySlotText, firstInstances, holdsTwoPeople, matchRecords, modalitiesOf, needsCheck, rankPriors, recordsOf, studyOrder } from '../worklist/patientMatch';
import { openFromArchive, openingWords } from '../worklist/openPrior';
import { sameIdStudies } from '../worklist/sameIdStudies';
import { leftSeries, panesOf, partnerIn } from './keptPanes';

const PROTOCOL = '@leniewer/hp-current-prior';
/** Mammograms and MR have steps of their own for it, with more than two panes. */
const OWN_STEP = /current vs prior/i;

export type CurrentPrior = { /** Why it can't be had. */ off?: string; hint: string; on: boolean };

/** The prior to compare with: of those open, else of those in the archive. Only one of the same, confirmed patient. */
type Prior = { uid: string; isOpen: boolean; hint: string };
function findPrior(services: any): Prior | { off: string } {
  const { displaySetService } = services;
  // Until the panes are there, nothing can be put beside another.
  if (!services.hangingProtocolService.getActiveProtocol().protocol || !panesOf(services).length) return { off: 'The study is still opening' };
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
    if (best && !needsCheck(best.match.relation)) return { uid: best.studyInstanceUid, isOpen: openUids.includes(best.studyInstanceUid) && (!openingWords(best.studyInstanceUid) || !!partnerIn(services, best.studyInstanceUid)), hint: hintOf(best.date, best.match.gap) };
  }
  const open = openUids.map(uid => matchOf(displaySetService, uid).relation);
  const listed = archive.studies.filter(o => !openUids.includes(o.studyInstanceUid)).flatMap(o => matchRecords(records, [o.study])?.relation ?? []);
  return { off: study ? emptySlotText({ open, listed, archive: archive.check, mixed }) : 'Current study not loaded' };
}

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

/** Shown, and nothing is left to hang: a pane that stayed empty although its series is here is filled by the next press. */
const isHung = (services: any, priorUid: string) => isShown(services, priorUid) && (panesOf(services).some(p => studyOf(services, p) === priorUid) || !partnerIn(services, priorUid));

export function currentPrior(services: any): CurrentPrior {
  const prior = findPrior(services);
  if ('off' in prior) return { off: prior.off, hint: '', on: false };
  return { hint: (!prior.isOpen && openingWords(prior.uid)) || prior.hint, on: prior.isOpen && isHung(services, prior.uid) };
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

/** Hangs the current study beside its newest prior, or takes the prior away again. */
export async function toggleCurrentPrior(managers: any) {
  const { services } = managers.servicesManager;
  const prior = findPrior(services);
  if ('off' in prior) return;
  if (!prior.isOpen || !isHung(services, prior.uid)) return hang(managers, prior);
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
    // The list of the archive said that it is an earlier study of the same patient. Its images decide.
    if (matchOf(displaySetService, prior.uid).relation !== 'prior') {
      layOut(services, [left.uid, undefined]);
      // The next one then, if there is one: this one no longer counts as a prior.
      const next = findPrior(services);
      return 'off' in next || next.uid === prior.uid ? undefined : hang(managers, next);
    }
  }
  const partner = partnerIn(services, prior.uid, left);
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
    if (partner !== rightPane.displaySetInstanceUIDs[0]) viewportGridService.setDisplaySetsForViewports([{ viewportId: rightPane.viewportId, displaySetInstanceUIDs: partner ? [partner] : [], displaySetOptions: [{ id: 'priorDisplaySetId', ...(partner ? {} : { leniewerStudy: prior.uid }) }] }]);
    return;
  }
  layOut(services, [left.uid, partner], partner ? undefined : prior.uid);
}
