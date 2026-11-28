import dcmjs from 'dcmjs';
import dicomImageLoader from '@cornerstonejs/dicom-image-loader';
import { DicomMetadataStore } from '@ohif/core';

/**
 * Reads DICOM files the user picked or dropped into the in-browser metadata
 * store, for the `dicomlocal` data source. Nothing is uploaded: the bytes stay
 * in browser memory (cornerstone's file manager) until the tab is closed.
 */
export type LocalLoadResult = {
  studyInstanceUIDs: string[];
  loaded: number;
  skipped: number;
};

const BATCH = 16;

// fileManager ids look like `dicomfile:<index>`; remove() takes the index.
const forget = (imageId: string) =>
  dicomImageLoader.wadouri.fileManager.remove(Number(imageId.split(':')[1]));

async function addFile(file: File): Promise<string | null> {
  const imageId = dicomImageLoader.wadouri.fileManager.add(file);
  try {
    const buffer = await dicomImageLoader.wadouri.loadFileRequest(imageId);
    const dicomData = dcmjs.data.DicomMessage.readFile(buffer);
    const dataset = dcmjs.data.DicomMetaDictionary.naturalizeDataset(dicomData.dict);
    if (!dataset.StudyInstanceUID || !dataset.SeriesInstanceUID || !dataset.SOPInstanceUID) {
      forget(imageId);
      return null; // DICOMDIR and other non-image objects
    }
    dataset.url = imageId;
    dataset._meta = dcmjs.data.DicomMetaDictionary.namifyDataset(dicomData.meta);
    dataset.AvailableTransferSyntaxUID =
      dataset.AvailableTransferSyntaxUID || dataset._meta.TransferSyntaxUID?.Value?.[0];
    DicomMetadataStore.addInstance(dataset);
    return dataset.StudyInstanceUID;
  } catch {
    forget(imageId);
    return null; // not DICOM (thumbnails, reports, .DS_Store, …)
  }
}

export async function loadLocalFiles(
  files: File[],
  onProgress?: (done: number, total: number) => void
): Promise<LocalLoadResult> {
  const studies = new Set<string>();
  let loaded = 0;
  for (let i = 0; i < files.length; i += BATCH) {
    const uids = await Promise.all(files.slice(i, i + BATCH).map(addFile));
    for (const uid of uids) {
      if (uid) {
        studies.add(uid);
        loaded += 1;
      }
    }
    onProgress?.(Math.min(i + BATCH, files.length), files.length);
  }
  return { studyInstanceUIDs: [...studies], loaded, skipped: files.length - loaded };
}

/** Files from a drop, walking into dropped folders (Chrome, Edge, Firefox, Safari). */
export async function filesFromDrop(dt: DataTransfer): Promise<File[]> {
  const entries = [...(dt.items || [])]
    .map(item => (item.kind === 'file' ? item.webkitGetAsEntry?.() : null))
    .filter(Boolean) as FileSystemEntry[];
  if (!entries.length) {
    return [...(dt.files || [])];
  }
  const out: File[] = [];
  const walk = async (entry: FileSystemEntry): Promise<void> => {
    if (entry.isFile) {
      out.push(await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej)));
      return;
    }
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    // readEntries returns at most ~100 entries per call; read until empty.
    for (;;) {
      const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
      if (!batch.length) break;
      for (const child of batch) await walk(child);
    }
  };
  for (const entry of entries) await walk(entry);
  return out;
}
