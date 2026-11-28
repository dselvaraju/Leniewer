import { DicomMetadataStore } from '@ohif/core';
import { KeyImage, keyImageStore } from './keyImageStore';
import {
  buildKeyObjectSelection,
  isKeyImageKos,
  kosTimestamp,
  KosReference,
  readKeyObjectSelection,
  toPart10,
} from './kos';

/**
 * Keeps key images in step with the archive:
 * - save: writes one Key Object Selection per open study (STOW-RS);
 * - read: when a study opens, adds the images of its newest key-image KOS.
 *
 * `synced` records, per study, the last KOS read or written and the set of
 * images it held, so a KOS is read only once (removing a flag here is not
 * undone on the next open) and the panel can tell whether there are unsaved changes.
 */
const SYNC_KEY = 'leniewer.keyImages.synced.v1';
type SyncState = Record<string, { kosUid: string; signature: string; at: string }>;

const listeners = new Set<() => void>();
let synced: SyncState = loadSynced();
let version = 0;

function loadSynced(): SyncState {
  try {
    return JSON.parse(localStorage.getItem(SYNC_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function setSynced(studyUid: string, kosUid: string) {
  synced = { ...synced, [studyUid]: { kosUid, signature: signature(studyUid), at: new Date().toISOString() } };
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(synced));
  } catch {
    /* keep in memory */
  }
  version += 1;
  listeners.forEach(l => l());
}

const frameOf = (imageId: string) => Number(/\/frames\/(\d+)/.exec(imageId)?.[1] ?? 0) || undefined;

/** Order-independent identity of a study's key images. */
function signature(studyUid: string) {
  return keyImageStore
    .list([studyUid])
    .map(k => `${k.sopInstanceUid}#${frameOf(k.imageId) ?? ''}`)
    .sort()
    .join('|');
}

export type ArchiveState = 'saved' | 'unsaved' | 'empty';

export const keyImageSync = {
  /** Per study: saved (archive matches), unsaved (local changes), empty (nothing flagged). */
  state(studyUid: string): ArchiveState {
    const sig = signature(studyUid);
    if (!sig) return 'empty';
    return synced[studyUid]?.signature === sig ? 'saved' : 'unsaved';
  },
  subscribe(l: () => void) {
    listeners.add(l);
    const off = keyImageStore.subscribe(l);
    return () => {
      listeners.delete(l);
      off();
    };
  },
  getVersion: () => `${version}.${keyImageStore.getVersion()}`,
};

function getInstance(k: KeyImage) {
  return DicomMetadataStore.getInstance(k.studyInstanceUid, k.seriesInstanceUid, k.sopInstanceUid);
}

/** Saves the key images of each given study to the archive. Returns the studies saved. */
export async function saveKeyImagesToArchive({ extensionManager }, studyUids: string[]) {
  const [dataSource] = extensionManager.getActiveDataSource();
  if (typeof dataSource?.store?.dicom !== 'function') {
    throw new Error('This archive does not accept saved objects.');
  }
  const saved: string[] = [];
  for (const studyUid of studyUids) {
    if (keyImageSync.state(studyUid) !== 'unsaved') continue;
    const items = keyImageStore.list([studyUid]);
    const refs: KosReference[] = [];
    let study: any;
    for (const k of items) {
      const inst: any = getInstance(k);
      if (!inst?.SOPClassUID) continue;
      study ??= inst;
      const multiFrame = Number(inst.NumberOfFrames ?? 1) > 1;
      refs.push({
        seriesInstanceUid: k.seriesInstanceUid,
        sopInstanceUid: k.sopInstanceUid,
        sopClassUid: inst.SOPClassUID,
        ...(multiFrame && frameOf(k.imageId) ? { frameNumber: frameOf(k.imageId) } : {}),
      });
    }
    if (!refs.length) continue;
    const dataset = buildKeyObjectSelection({ ...study, StudyInstanceUID: studyUid }, refs);
    await dataSource.store.dicom(toPart10(dataset));
    setSynced(studyUid, dataset.SOPInstanceUID);
    saved.push(studyUid);
  }
  return saved;
}

/**
 * Reads key-image KOS documents as their series metadata arrives and adds the
 * images they select. Returns a function that stops listening.
 */
export function startKeyImageImport({ servicesManager }) {
  const { displaySetService } = servicesManager.services;
  // Newest unread KOS per study, waiting for its image series to be loaded.
  const pending = new Map<string, { kosUid: string; at: string; refs: KosReference[] }>();

  const consider = (StudyInstanceUID: string, SeriesInstanceUID: string) => {
    const series = DicomMetadataStore.getSeries(StudyInstanceUID, SeriesInstanceUID);
    const kos = (series?.instances ?? []).filter(isKeyImageKos);
    for (const inst of kos) {
      const at = kosTimestamp(inst);
      const current = pending.get(StudyInstanceUID);
      if (synced[StudyInstanceUID]?.kosUid === inst.SOPInstanceUID) continue;
      if (synced[StudyInstanceUID] && at <= isoToDicom(synced[StudyInstanceUID].at)) continue;
      if (current && current.at >= at) continue;
      pending.set(StudyInstanceUID, { kosUid: inst.SOPInstanceUID, at, refs: readKeyObjectSelection(inst) });
    }
  };

  const resolve = () => {
    for (const [studyUid, p] of pending) {
      const entries: KeyImage[] = [];
      let missing = false;
      for (const r of p.refs) {
        const ds = displaySetService
          .getActiveDisplaySets()
          .find(d => d.SeriesInstanceUID === r.seriesInstanceUid && d.images?.length);
        if (!ds) {
          missing = true;
          break;
        }
        const index = ds.images.findIndex(
          (i: any) =>
            i.SOPInstanceUID === r.sopInstanceUid && (!r.frameNumber || frameOf(i.imageId) === r.frameNumber)
        );
        if (index < 0) continue; // referenced image no longer in the archive
        const img = ds.images[index];
        entries.push({
          imageId: img.imageId,
          imageIndex: index,
          displaySetInstanceUID: ds.displaySetInstanceUID,
          studyInstanceUid: studyUid,
          seriesInstanceUid: r.seriesInstanceUid,
          sopInstanceUid: r.sopInstanceUid,
          instanceNumber: img.InstanceNumber,
          seriesDescription: ds.SeriesDescription,
          seriesNumber: ds.SeriesNumber,
          modality: ds.Modality,
          studyDate: img.StudyDate ?? ds.StudyDate,
          flaggedAt: new Date().toISOString(),
        });
      }
      if (missing) continue;
      pending.delete(studyUid);
      keyImageStore.add(entries);
      setSynced(studyUid, p.kosUid);
    }
  };

  const subs = [
    DicomMetadataStore.subscribe(DicomMetadataStore.EVENTS.INSTANCES_ADDED, ({ StudyInstanceUID, SeriesInstanceUID }) => {
      consider(StudyInstanceUID, SeriesInstanceUID);
      resolve();
    }),
    displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, resolve),
  ];
  // Series already in the store (e.g. the study was opened earlier in this session).
  DicomMetadataStore.getStudyInstanceUIDs?.().forEach((studyUid: string) =>
    DicomMetadataStore.getStudy(studyUid)?.series?.forEach((s: any) => consider(studyUid, s.SeriesInstanceUID))
  );
  resolve();
  return () => subs.forEach(s => s.unsubscribe());
}

/** 2026-11-28T13:59:22.000Z → 20261128135922 in local time, like kosTimestamp. */
function isoToDicom(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
