import { DicomMetadataStore } from '@ohif/core';
import { kosTime } from '../keyImages/kos';
import { frameOf, pictureKey } from '../keyImages/frames';
import { keyImageStore } from '../keyImages/keyImageStore';
import { keyImageSync, keysOf } from '../keyImages/keyImageSync';
import { openStudy } from '../overlays/useStudyRelation';
import { sendToArchive } from '../saving/send';
import { patientVersions, tagsForSaving } from '../saving/whoseStudy';
import { readFindings } from '../findings/findings';
import { ReportImage, reportContents } from './collect';
import { displayName, NO_NAME, savedTags } from '../worklist/patientMatch';
import { buildReportSr, isLeniewerReport, measurementText, readReportSr } from './reportSr';
import type { Text } from './drafts';
import { reportStore } from './reportStore';
import { notIn, NotOpen, OtherReport, ReportStatus, statusOf, Stored, textOf } from './status';

/** The name on each report stored in this session, by its SOP Instance UID. Never written to this workstation. */
const storedNames = new Map<string, string>();

/** What the reports stored or read in this session hold, by SOP Instance UID. Never written to this workstation: lines carry the reader's words. */
const stored = new Map<string, Stored>();

/** The newest report of each study that the archive listed, by study. Never written to this workstation. */
const newestInArchive = new Map<string, OtherReport & { srUid: string; at: number; findings: string; impression: string }>();
/** Reports whose text was shown here. */
const shownHere = new Set<string>();

/** Counts the openings of a study: findings live no longer than one. */
let visit = 0;

const linesOf = (services: any, studyUid: string) => reportContents(services, studyUid).measurements.map(measurementText);
const imagesOf = (keyImages: ReportImage[]) => keyImages.map(k => pictureKey(k.sopInstanceUid, k.frameNumber ?? frameOf(k.imageId)));
const storedOf = (studyUid: string) => stored.get(reportStore.get(studyUid).savedSrUid ?? '');

/** The key images that a report would name: not those whose image is not here. */
export const writtenImages = (services: any, studyUid: string) => imagesOf(reportContents(services, studyUid).keyImages);

/** Whether the archive has the report as it is now: text, findings and key images. */
export const reportStatus = (services: any, studyUid: string): ReportStatus =>
  statusOf(reportStore.get(studyUid), { lines: linesOf(services, studyUid), images: keysOf(studyUid), written: writtenImages(services, studyUid) }, storedOf(studyUid));

/** What the saved report has that is not open: saving again leaves it out, and paper cannot show it. */
export function notOpenHere(services: any, studyUid: string): NotOpen {
  const held = storedOf(studyUid);
  if (!held) return reportStore.get(studyUid).savedSrUid ? 'unknown' : { lines: [], images: 0 };
  if (held.here) return { lines: [], images: 0 };
  return { lines: notIn(held.lines, linesOf(services, studyUid)), images: notIn(held.images, writtenImages(services, studyUid)).length };
}

/** Whether the report was saved in this opening of the study. */
export const savedHere = (studyUid: string) => !!storedOf(studyUid)?.here;

/** A later report in the archive that was not taken over because of unsaved text here. */
export function otherReport(studyUid: string): OtherReport | undefined {
  const { savedSrUid, savedAt = 0 } = reportStore.get(studyUid);
  const newest = newestInArchive.get(studyUid);
  return newest && newest.srUid !== savedSrUid && !shownHere.has(newest.srUid) && newest.at > savedAt ? newest : undefined;
}

/** Shows that report. The text here is put aside, and can be brought back. */
export function showOtherReport(studyUid: string) {
  const newest = newestInArchive.get(studyUid);
  if (!newest || !otherReport(studyUid) || reportStore.texts(studyUid).length) return;
  const { srUid, at, final, findings, impression } = newest;
  const mine = reportStore.get(studyUid);
  // What the archive has needs no keeping here.
  const unsaved = [textOf(mine) !== mine.savedText && mine, reportStore.aside(studyUid)].filter((t): t is Text => !!t);
  shownHere.add(srUid);
  reportStore.markSaved(studyUid, { srUid, at, final, findings, impression }, true);
  reportStore.choose(studyUid, { findings, impression }, unsaved);
}

/** Why the report of a study that names two people is not saved, and what of one that already was. */
export function refusedText(studyUid: string, status: ReportStatus): string {
  const { savedSrUid } = reportStore.get(studyUid);
  if (!savedSrUid) return 'More than one patient in this study: this report cannot be saved to the archive. The draft stays on this workstation.';
  const name = storedReportName(studyUid);
  const changed = status === 'changed' ? ' Your changes cannot be saved to the archive and stay on this workstation.' : '';
  return `More than one patient in this study. The saved report is in the archive under ${name ? `the name ${name}` : 'one of their names'} and needs checking.${changed}`;
}

/** The name that the study's report has in the archive, where it is known. */
export function storedReportName(studyUid: string): string | undefined {
  const { savedSrUid } = reportStore.get(studyUid);
  if (!savedSrUid) return undefined;
  const all = DicomMetadataStore.getStudy(studyUid)?.series?.flatMap((s: any) => s.instances ?? []) ?? [];
  const sr: any = all.find((i: any) => i.SOPInstanceUID === savedSrUid);
  return sr ? displayName(sr.PatientName) || NO_NAME : storedNames.get(savedSrUid);
}

/** How many findings leaving the study would lose where a report was begun on this workstation: also those that no report of it takes. */
export function findingsToLose(services: any, studyUid: string): number {
  const { savedText, savedImages, ...report } = reportStore.get(studyUid);
  const begun = (report.findings.trim() || report.impression.trim()) && (savedImages || savedText !== textOf(report));
  if (!begun) return 0;
  const all = readFindings(services);
  const own = all.filter(f => f.studyUid === studyUid);
  return all.length - own.length + notIn(own.map(measurementText), storedOf(studyUid)?.lines ?? []).length;
}

/** Everything the report of a study would hold if it were saved now, and the versions of the patient's details where series differ. */
export function reportNow(services: any, studyUid: string) {
  const { findings, impression } = reportStore.get(studyUid);
  const tags = savedTags(openStudy(services.displaySetService, studyUid));
  return { tags, versions: patientVersions(studyUid), findings, impression, ...reportContents(services, studyUid) };
}
/** What other windows wrote counts too, also where the news of it did not come. */
export function catchUp(studyUid: string) {
  reportStore.catchUp(studyUid);
  keyImageStore.catchUp();
}
export type ReportNow = ReturnType<typeof reportNow>;

/** The same for two reports that would be written the same. */
const asWritten = ({ tags, findings, impression, measurements, keyImages }: ReportNow) =>
  JSON.stringify([tags, findings, impression, measurements.map(m => [measurementText(m), m.sopInstanceUid, m.frameNumber]), keyImages.map(k => [k.sopInstanceUid, k.frameNumber])]);
export const sameReport = (a: ReportNow, b: ReportNow) => asWritten(a) === asWritten(b);

/**
 * Saves the study's report to the archive as a new SR, if it still is what the
 * reader was `shown`. Undefined when the reader chose not to, or while another
 * save of it runs.
 */
export async function saveReport({ servicesManager, extensionManager }, studyUid: string, final: boolean, shown: ReportNow): Promise<'saved' | 'changed' | undefined> {
  if (!keyImageSync.canSave(extensionManager)) {
    throw new Error('This archive does not accept reports');
  }
  const end = reportStore.startSaving(studyUid, final ? 'final' : 'draft');
  if (!end) return undefined;
  try {
    if (!(await tagsForSaving([studyUid], 'report'))) return undefined;
    const [dataSource] = extensionManager.getActiveDataSource();
    // What is sent is what is recorded: the reader may go on typing while the archive answers.
    catchUp(studyUid);
    const now = reportNow(servicesManager.services, studyUid);
    if (reportStore.texts(studyUid).length || !sameReport(now, shown)) return 'changed';
    const { tags, findings, impression, measurements, keyImages } = now;
    const images = keysOf(studyUid);
    const dataset = buildReportSr({ ...tags, StudyInstanceUID: studyUid }, { findings, impression, final, measurements, keyImages });
    const srUid = dataset.SOPInstanceUID;
    const opening = visit;
    await sendToArchive(dataSource, dataset);
    storedNames.set(srUid, displayName(dataset.PatientName) || NO_NAME);
    stored.set(srUid, { lines: measurements.map(measurementText), images: imagesOf(keyImages), here: opening === visit });
    reportStore.markSaved(studyUid, { srUid, at: kosTime(dataset), final, findings, impression, images });
    return 'saved';
  } finally {
    end();
  }
}

/**
 * Reads the newest Leniewer report SR of each study as its metadata arrives.
 * It replaces the local text only when it is newer than what this
 * workstation last saved or read, and no unsaved text is here, shown or put
 * aside. Otherwise it is named, and shown when the reader asks (`otherReport`).
 */
export function startReportImport() {
  visit += 1;
  stored.forEach(held => (held.here = false));
  const consider = (studyUid: string, seriesUid: string) => {
    const series: any = DicomMetadataStore.getSeries(studyUid, seriesUid);
    const newest = (series?.instances ?? [])
      .filter(isLeniewerReport)
      .sort((a: any, b: any) => kosTime(b) - kosTime(a))[0];
    if (!newest) return;
    const { lines, images, ...read } = readReportSr(newest);
    if (!stored.has(newest.SOPInstanceUID)) stored.set(newest.SOPInstanceUID, { lines, images, here: false });
    const local = reportStore.get(studyUid);
    const at = kosTime(newest);
    if (at >= (newestInArchive.get(studyUid)?.at ?? 0)) {
      newestInArchive.set(studyUid, { srUid: newest.SOPInstanceUID, at, ...read, date: newest.ContentDate, time: newest.ContentTime });
    }
    // Known already, but not what it holds: that is kept in memory only.
    if (local.savedSrUid === newest.SOPInstanceUID) return reportStore.touch();
    if (local.savedAt && at <= local.savedAt) return;
    // However old: text that nobody saved is not replaced by another reader's.
    const unsavedLocalEdits = !!reportStore.aside(studyUid) || textOf(local) !== (local.savedText ?? textOf({ findings: '', impression: '' }));
    if (unsavedLocalEdits || reportStore.texts(studyUid).length) return reportStore.touch();
    shownHere.add(newest.SOPInstanceUID);
    reportStore.markSaved(studyUid, { srUid: newest.SOPInstanceUID, at, ...read }, true);
  };

  const sub = DicomMetadataStore.subscribe(
    DicomMetadataStore.EVENTS.INSTANCES_ADDED,
    ({ StudyInstanceUID, SeriesInstanceUID }) => consider(StudyInstanceUID, SeriesInstanceUID)
  );
  DicomMetadataStore.getStudyInstanceUIDs?.().forEach((studyUid: string) =>
    DicomMetadataStore.getStudy(studyUid)?.series?.forEach((s: any) => consider(studyUid, s.SeriesInstanceUID))
  );
  return () => sub.unsubscribe();
}
