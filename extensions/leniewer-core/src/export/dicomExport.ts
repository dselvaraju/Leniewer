import { api } from 'dicomweb-client';
import { Zip, ZipPassThrough } from 'fflate';
import { DicomMetadataStore } from '@ohif/core';
import { readDicomFile } from '../nonImage/data/dicomFile';
import { holdsTwoPeople, recordsOf } from '../worklist/patientMatch';
import { deidentifyPart10, mayHaveBurnedInText } from './deidentify';

/**
 * Exports original DICOM files of a series or study as a .zip, optionally
 * de-identified. Files are fetched one by one over DICOMweb (WADO-RS) and
 * streamed into the archive uncompressed (pixel data barely compresses
 * further, and storing is fast).
 */
export interface ExportScope {
  studyInstanceUid: string;
  /** Limit to one series; the whole study otherwise. */
  seriesInstanceUid?: string;
}

export interface DicomExportOptions extends ExportScope {
  deidentify: boolean;
  keepDates: boolean;
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
}

interface Ref {
  seriesInstanceUid: string;
  sopInstanceUid: string;
  seriesNumber?: number;
  instanceNumber?: number;
  modality?: string;
}

/** The instances in scope, from the metadata already loaded for the viewer. */
export function instancesInScope(scope: ExportScope): Ref[] {
  const study: any = DicomMetadataStore.getStudy(scope.studyInstanceUid);
  const refs: Ref[] = [];
  for (const s of study?.series ?? []) {
    if (scope.seriesInstanceUid && s.SeriesInstanceUID !== scope.seriesInstanceUid) continue;
    for (const inst of s.instances ?? []) {
      refs.push({
        seriesInstanceUid: s.SeriesInstanceUID,
        sopInstanceUid: inst.SOPInstanceUID,
        seriesNumber: inst.SeriesNumber,
        instanceNumber: inst.InstanceNumber,
        modality: inst.Modality,
      });
    }
  }
  return refs;
}

/** Series in scope whose pixels may carry burned-in patient details. */
export function burnedInWarnings(scope: ExportScope): string[] {
  const study: any = DicomMetadataStore.getStudy(scope.studyInstanceUid);
  return (study?.series ?? [])
    .filter((s: any) => !scope.seriesInstanceUid || s.SeriesInstanceUID === scope.seriesInstanceUid)
    .filter((s: any) => (s.instances ?? []).some(mayHaveBurnedInText))
    .map((s: any) => {
      const i = s.instances?.[0] ?? {};
      return [i.Modality, i.SeriesNumber !== undefined ? `Se ${i.SeriesNumber}` : '', i.SeriesDescription]
        .filter(Boolean)
        .join(' · ');
    });
}

/** Everyone in it would get one pseudonym, and so become one person. */
export const TWO_PEOPLE_EXPORT = 'More than one patient in this study, so the whole study cannot be de-identified. Export one series at a time';
export const mixesPeople = (scope: ExportScope, deidentify: boolean): boolean =>
  deidentify && !scope.seriesInstanceUid && holdsTwoPeople(recordsOf(DicomMetadataStore.getStudy(scope.studyInstanceUid)));

/** Whether the data source can hand out original files (static demo hosting cannot). */
export function canExportDicom(extensionManager): boolean {
  const [ds] = extensionManager.getActiveDataSource?.() ?? [];
  const config = ds?.getConfig?.() ?? {};
  return !!config.wadoRoot && !config.staticWado;
}

const NO_ANSWER_MS = 30_000;

const pad = (n: number | undefined, w: number) => String(n ?? 0).padStart(w, '0');
const safe = (s: string) => s.replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 60);

/** One original file. A file that fails or never comes ends the export, and is named. */
async function retrieve(client: any, options: DicomExportOptions, r: Ref, which: string): Promise<ArrayBuffer> {
  let heard = Date.now();
  let timer = 0;
  let onAbort = () => {};
  const stopped = new Promise<never>((_, reject) => {
    onAbort = () => reject(new DOMException('Export cancelled', 'AbortError'));
    options.signal?.addEventListener('abort', onAbort);
    timer = window.setInterval(() => Date.now() - heard > NO_ANSWER_MS && reject(new Error('no answer')), 1_000);
  });
  try {
    const parts = await Promise.race([
      client.retrieveInstance({
        studyInstanceUID: options.studyInstanceUid,
        seriesInstanceUID: r.seriesInstanceUid,
        sopInstanceUID: r.sopInstanceUid,
        progressCallback: () => (heard = Date.now()),
      }),
      stopped,
    ]);
    return Array.isArray(parts) ? parts[0] : parts;
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new Error(`${which} could not be loaded from the archive. Nothing was exported`);
  } finally {
    window.clearInterval(timer);
    options.signal?.removeEventListener('abort', onAbort);
  }
}

export async function exportDicomZip(
  { servicesManager, extensionManager },
  options: DicomExportOptions
): Promise<{ blob: Blob; files: number; filename: string }> {
  if (mixesPeople(options, options.deidentify)) throw new Error(TWO_PEOPLE_EXPORT);
  const [ds] = extensionManager.getActiveDataSource();
  const config = ds.getConfig();
  const headers = servicesManager.services.userAuthenticationService?.getAuthorizationHeader?.() ?? {};
  const client = new api.DICOMwebClient({ url: config.wadoRoot, headers, singlepart: false });
  const refs = instancesInScope(options);
  if (!refs.length) throw new Error('No images to export');

  // One pseudonym and UID map per export, so the files stay consistent with each other.
  const pseudonym = `ANON-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const uidMap = new Map<string, string>();

  const chunks: Uint8Array[] = [];
  let zipError: Error | undefined;
  const zip = new Zip((err, chunk) => {
    if (err) zipError = err;
    else chunks.push(chunk);
  });
  const add = (name: string, data: Uint8Array) => {
    const entry = new ZipPassThrough(name);
    zip.add(entry);
    entry.push(data, true);
  };

  let done = 0;
  for (const r of refs) {
    if (options.signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');
    const which = `Image ${r.instanceNumber ?? done + 1} of series ${r.seriesNumber ?? '?'}`;
    let buffer: ArrayBuffer = await retrieve(client, options, r, which);
    try {
      readDicomFile(new Uint8Array(buffer), r.sopInstanceUid);
    } catch {
      throw new Error(`${which} came damaged or was another file. Nothing was exported`);
    }
    if (options.deidentify) {
      buffer = deidentifyPart10(buffer, { pseudonym, keepDates: options.keepDates, uidMap });
    }
    add(`DICOM/S${pad(r.seriesNumber, 4)}/I${pad(r.instanceNumber, 5)}_${done + 1}.dcm`, new Uint8Array(buffer));
    done += 1;
    options.onProgress?.(done, refs.length);
  }

  add(
    'README.txt',
    new TextEncoder().encode(
      [
        `Exported from Leniewer on ${new Date().toISOString()}.`,
        `${refs.length} DICOM file(s) in the DICOM folder, one subfolder per series.`,
        options.deidentify
          ? `De-identified (DICOM PS3.15 Basic Profile, patient characteristics retained${
              options.keepDates ? ', dates retained' : ''
            }). Patient name and ID are now ${pseudonym}. Text burned into the pixels is not removed.`
          : 'Original files, NOT de-identified: they contain patient information.',
        'Leniewer is not cleared for diagnostic use.',
      ].join('\r\n')
    )
  );
  zip.end();
  if (zipError) throw zipError;

  const first: any = DicomMetadataStore.getStudy(options.studyInstanceUid)?.series?.[0]?.instances?.[0] ?? {};
  const label = options.deidentify ? pseudonym : safe(String(first.PatientID ?? 'study'));
  // A de-identified export carries no date in its name: the name leaves the archive too.
  const date = options.deidentify ? '' : `_${safe(String(first.StudyDate ?? ''))}`;
  const filename = `${label}${date}_${options.seriesInstanceUid ? 'series' : 'study'}.zip`;
  return { blob: new Blob(chunks, { type: 'application/zip' }), files: refs.length, filename };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
