import { DicomMetadataStore } from '@ohif/core';
import { kosTime, toPart10 } from '../keyImages/kos';
import { keyImageSync, keysOf } from '../keyImages/keyImageSync';
import { tagsForSaving } from '../saving/whoseStudy';
import { reportContents } from './collect';
import { displayName, NO_NAME } from '../worklist/patientMatch';
import { buildReportSr, isLeniewerReport, measurementText, readReportSr } from './reportSr';
import { reportStore } from './reportStore';
import { notIn, ReportStatus, statusOf, Stored, textOf } from './status';

/** The name on each report stored in this session, by its SOP Instance UID. Never written to this workstation. */
const storedNames = new Map<string, string>();

/** What the reports stored or read in this session hold, by SOP Instance UID. Never written to this workstation: lines carry the reader's words. */
const stored = new Map<string, Stored>();

/** Counts the openings of a study: findings live no longer than one. */
let visit = 0;

const linesOf = (services: any, studyUid: string) => reportContents(services, studyUid).measurements.map(measurementText);
const storedOf = (studyUid: string) => stored.get(reportStore.get(studyUid).savedSrUid ?? '');

/** Whether the archive has the report as it is now: text, findings and key images. */
export const reportStatus = (services: any, studyUid: string): ReportStatus =>
  statusOf(reportStore.get(studyUid), { lines: linesOf(services, studyUid), images: keysOf(studyUid) }, storedOf(studyUid));

/** Lines of the saved report whose findings are not open: saving again leaves them out. */
export function notOpenHere(services: any, studyUid: string): string[] {
  const held = storedOf(studyUid);
  return held && !held.here ? notIn(held.lines, linesOf(services, studyUid)) : [];
}

/** The name that the study's report has in the archive, where it is known. */
export function storedReportName(studyUid: string): string | undefined {
  const { savedSrUid } = reportStore.get(studyUid);
  if (!savedSrUid) return undefined;
  const all = DicomMetadataStore.getStudy(studyUid)?.series?.flatMap((s: any) => s.instances ?? []) ?? [];
  const sr: any = all.find((i: any) => i.SOPInstanceUID === savedSrUid);
  return sr ? displayName(sr.PatientName) || NO_NAME : storedNames.get(savedSrUid);
}

/**
 * Saves the study's report to the archive as a new SR. Returns its SOP Instance
 * UID, or undefined when the reader chose not to, or while another save of it runs.
 */
export async function saveReport({ servicesManager, extensionManager }, studyUid: string, final: boolean) {
  if (!keyImageSync.canSave(extensionManager)) {
    throw new Error('This archive does not accept reports');
  }
  const end = reportStore.startSaving(studyUid, final ? 'final' : 'draft');
  if (!end) return undefined;
  try {
    const tags = await tagsForSaving([studyUid], 'report');
    if (!tags) return undefined;
    const [dataSource] = extensionManager.getActiveDataSource();
    // What is sent is what is recorded: the reader may go on typing while the archive answers.
    const { findings, impression } = reportStore.get(studyUid);
    const { measurements, keyImages } = reportContents(servicesManager.services, studyUid);
    const images = keysOf(studyUid);
    const dataset = buildReportSr({ ...tags.get(studyUid), StudyInstanceUID: studyUid }, { findings, impression, final, measurements, keyImages });
    const srUid = dataset.SOPInstanceUID;
    const opening = visit;
    await dataSource.store.dicom(toPart10(dataset));
    storedNames.set(srUid, displayName(dataset.PatientName) || NO_NAME);
    stored.set(srUid, { lines: measurements.map(measurementText), images, here: opening === visit });
    reportStore.markSaved(studyUid, { srUid, at: kosTime(dataset), final, findings, impression, images });
    return srUid;
  } finally {
    end();
  }
}

/**
 * Reads the newest Leniewer report SR of each study as its metadata arrives.
 * It replaces the local text only when it is newer than what this
 * workstation last saved or read, and there are no unsaved local edits made
 * after it was written.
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
    // Known already, but not what it holds: that is kept in memory only.
    if (local.savedSrUid === newest.SOPInstanceUID) return reportStore.touch();
    if (local.savedAt && at <= local.savedAt) return;
    const unsavedLocalEdits = local.updatedAt > at && textOf(local) !== (local.savedText ?? textOf({ findings: '', impression: '' }));
    if (unsavedLocalEdits) return;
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
