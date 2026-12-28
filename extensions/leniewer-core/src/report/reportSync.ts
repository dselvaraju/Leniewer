import { DicomMetadataStore } from '@ohif/core';
import { kosTime, toPart10 } from '../keyImages/kos';
import { keyImageSync } from '../keyImages/keyImageSync';
import { tagsForSaving } from '../saving/whoseStudy';
import { collectFindings, collectKeyImages } from './collect';
import { displayName, NO_NAME } from '../worklist/patientMatch';
import { buildReportSr, isLeniewerReport, readReportSr } from './reportSr';
import { reportStore, textOf } from './reportStore';

/** The name on each report stored in this session, by its SOP Instance UID. Never written to this workstation. */
const storedNames = new Map<string, string>();

/** The name that the study's report has in the archive, where it is known. */
export function storedReportName(studyUid: string): string | undefined {
  const { savedSrUid } = reportStore.get(studyUid);
  if (!savedSrUid) return undefined;
  const all = DicomMetadataStore.getStudy(studyUid)?.series?.flatMap((s: any) => s.instances ?? []) ?? [];
  const sr: any = all.find((i: any) => i.SOPInstanceUID === savedSrUid);
  return sr ? displayName(sr.PatientName) || NO_NAME : storedNames.get(savedSrUid);
}

/** Saves the study's report to the archive as a new SR. Returns its SOP Instance UID, or undefined when the reader chose not to. */
export async function saveReport({ servicesManager, extensionManager }, studyUid: string, final: boolean) {
  if (!keyImageSync.canSave(extensionManager)) {
    throw new Error('This archive does not accept reports');
  }
  const tags = await tagsForSaving([studyUid], 'report');
  if (!tags) return undefined;
  const [dataSource] = extensionManager.getActiveDataSource();
  const report = reportStore.get(studyUid);
  const dataset = buildReportSr(
    { ...tags.get(studyUid), StudyInstanceUID: studyUid },
    {
      findings: report.findings,
      impression: report.impression,
      final,
      measurements: collectFindings(servicesManager.services.measurementService, studyUid),
      keyImages: collectKeyImages(studyUid),
    }
  );
  await dataSource.store.dicom(toPart10(dataset));
  storedNames.set(dataset.SOPInstanceUID, displayName(dataset.PatientName) || NO_NAME);
  reportStore.markSaved(studyUid, { srUid: dataset.SOPInstanceUID, at: kosTime(dataset), final });
  return dataset.SOPInstanceUID;
}

/**
 * Reads the newest Leniewer report SR of each study as its metadata arrives.
 * It replaces the local text only when it is newer than what this
 * workstation last saved or read, and there are no unsaved local edits made
 * after it was written.
 */
export function startReportImport() {
  const consider = (studyUid: string, seriesUid: string) => {
    const series: any = DicomMetadataStore.getSeries(studyUid, seriesUid);
    const newest = (series?.instances ?? [])
      .filter(isLeniewerReport)
      .sort((a: any, b: any) => kosTime(b) - kosTime(a))[0];
    if (!newest) return;
    const local = reportStore.get(studyUid);
    const at = kosTime(newest);
    if (local.savedSrUid === newest.SOPInstanceUID) return;
    if (local.savedAt && at <= local.savedAt) return;
    const unsavedLocalEdits = local.updatedAt > at && textOf(local) !== (local.savedText ?? textOf({ findings: '', impression: '' }));
    if (unsavedLocalEdits) return;
    const { findings, impression, final } = readReportSr(newest);
    reportStore.markSaved(studyUid, { srUid: newest.SOPInstanceUID, at, final, findings, impression });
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
