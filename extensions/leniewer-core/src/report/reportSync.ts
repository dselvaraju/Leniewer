import { DicomMetadataStore } from '@ohif/core';
import { kosTime, toPart10 } from '../keyImages/kos';
import { keyImageSync } from '../keyImages/keyImageSync';
import { collectFindings, collectKeyImages } from './collect';
import { buildReportSr, isLeniewerReport, readReportSr } from './reportSr';
import { reportStore, textOf } from './reportStore';

/** Any image of the study, for patient and study attributes. */
function studyAttributes(studyUid: string) {
  const study: any = DicomMetadataStore.getStudy(studyUid);
  for (const s of study?.series ?? []) {
    const inst = s.instances?.[0];
    if (inst && !isLeniewerReport(inst)) return inst;
  }
  return { StudyInstanceUID: studyUid };
}

/** Saves the study's report to the archive as a new SR. Returns its SOP Instance UID. */
export async function saveReport({ servicesManager, extensionManager }, studyUid: string, final: boolean) {
  if (!keyImageSync.canSave(extensionManager)) {
    throw new Error('This archive does not accept reports');
  }
  const [dataSource] = extensionManager.getActiveDataSource();
  const report = reportStore.get(studyUid);
  const dataset = buildReportSr(
    { ...studyAttributes(studyUid), StudyInstanceUID: studyUid },
    {
      findings: report.findings,
      impression: report.impression,
      final,
      measurements: collectFindings(servicesManager.services.measurementService, studyUid),
      keyImages: collectKeyImages(studyUid),
    }
  );
  await dataSource.store.dicom(toPart10(dataset));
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
