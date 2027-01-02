import { frameOf, isLocal, pictureKey as imageKey, placeOf } from './frames';
import { DicomMetadataStore } from '@ohif/core';
import { notIn } from '../report/status';
import { sendToArchive } from '../saving/send';
import { studyStorage } from '../saving/studyStorage';
import { tagsForSaving } from '../saving/whoseStudy';
import { KeyImage, keyImageStore } from './keyImageStore';
import {
  buildKeyObjectSelection,
  isKeyImageKos,
  kosTime,
  KosReference,
  readKeyObjectSelection,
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
/** time: when that KOS was written (ms since epoch, UTC). count: images it holds. */
type Synced = { kosUid: string; signature: string; time: number; count: number };
const soundSynced = (s: any): Synced | undefined =>
  typeof s?.kosUid === 'string' && typeof s.signature === 'string' && Number.isFinite(s.time) && Number.isFinite(s.count) ? s : undefined;
const kept = studyStorage<Synced>('leniewer.keyImages.synced.v2', 200, s => s.time, soundSynced);

const listeners = new Set<() => void>();
const synced: Record<string, Synced> = {};
let version = 0;

kept.takeOver<Record<string, Synced>>('leniewer.keyImages.synced.v1', old => Object.entries(old).map(([uid, s]) => !!kept.read(uid) || kept.write(uid, s)).every(Boolean));
const catchUp = () =>
  kept.studies().forEach(uid => {
    const now = kept.read(uid);
    if (now && JSON.stringify(now) !== JSON.stringify(synced[uid])) hear(uid, now);
  });
catchUp();
kept.follow(hear, catchUp);

function hear(studyUid: string, now: Synced) {
  synced[studyUid] = now;
  version += 1;
  listeners.forEach(l => l());
}

function setSynced(studyUid: string, kosUid: string, time: number, refs: KosReference[]) {
  const now = { kosUid, signature: refs.map(r => imageKey(r.sopInstanceUid, r.frameNumber)).sort().join('|'), time, count: refs.length };
  kept.write(studyUid, now);
  hear(studyUid, now);
}

/** A study's key images by file and frame. */
export const keysOf = (studyUid: string): string[] => keyImageStore.list([studyUid]).map(k => imageKey(k.sopInstanceUid, k.frame ?? frameOf(k.imageId)));

/** Order-independent identity of a study's key images. */
const signature = (studyUid: string) => keysOf(studyUid).sort().join('|');

/**
 * Per study:
 * - saved: the archive holds exactly these key images;
 * - unsaved: local changes not yet saved;
 * - archiveOnly: every flag was removed here, but the archive still holds a
 *   KOS (a KOS cannot be empty, and DICOMweb cannot delete it);
 * - empty: nothing flagged here or in the archive.
 */
export type ArchiveState = 'saved' | 'unsaved' | 'archiveOnly' | 'empty';

export const keyImageSync = {
  state(studyUid: string): ArchiveState {
    const sig = signature(studyUid);
    const s = synced[studyUid];
    if (!sig) return s?.signature ? 'archiveOnly' : 'empty';
    return s?.signature === sig ? 'saved' : 'unsaved';
  },
  /** How many of these key images the archive's KOS does not name. */
  notSaved: (studyUid: string, keys = keysOf(studyUid)): number => notIn(keys, synced[studyUid]?.signature.split('|') ?? []).length,
  /** Images in the archive's KOS for the study (as last read or saved here). */
  archivedCount: (studyUid: string) => synced[studyUid]?.count ?? 0,
  /** Whether the active data source accepts stored objects (STOW-RS). */
  canSave(extensionManager): boolean {
    const [ds] = extensionManager.getActiveDataSource?.() ?? [];
    return typeof ds?.store?.dicom === 'function' && ds?.getConfig?.()?.dicomUploadEnabled !== false;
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

/** Saves the key images of each given study to the archive. Returns the studies saved, or undefined when the reader chose not to. */
export async function saveKeyImagesToArchive({ extensionManager }, studyUids: string[]) {
  const [dataSource] = extensionManager.getActiveDataSource();
  if (!keyImageSync.canSave(extensionManager)) {
    throw new Error('This archive does not accept saved objects.');
  }
  const due = studyUids.filter(uid => keyImageSync.state(uid) === 'unsaved');
  const tags = await tagsForSaving(due, 'key images');
  if (!tags) return undefined;
  const saved: string[] = [];
  for (const studyUid of due) {
    const items = keyImageStore.list([studyUid]);
    const refs: KosReference[] = [];
    for (const k of items) {
      const inst: any = getInstance(k);
      if (!inst?.SOPClassUID) continue;
      const multiFrame = Number(inst.NumberOfFrames ?? 1) > 1;
      refs.push({
        seriesInstanceUid: k.seriesInstanceUid,
        sopInstanceUid: k.sopInstanceUid,
        sopClassUid: inst.SOPClassUID,
        ...(multiFrame ? { frameNumber: k.frame ?? frameOf(k.imageId) ?? 1 } : {}),
      });
    }
    if (!refs.length) continue;
    const dataset = buildKeyObjectSelection({ ...tags.get(studyUid), StudyInstanceUID: studyUid }, refs);
    await sendToArchive(dataSource, dataset);
    setSynced(studyUid, dataset.SOPInstanceUID, kosTime(dataset), refs);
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
  const pending = new Map<string, { kosUid: string; time: number; refs: KosReference[] }>();

  const consider = (StudyInstanceUID: string, SeriesInstanceUID: string) => {
    const series = DicomMetadataStore.getSeries(StudyInstanceUID, SeriesInstanceUID);
    const kos = (series?.instances ?? []).filter(isKeyImageKos);
    for (const inst of kos) {
      const time = kosTime(inst);
      const current = pending.get(StudyInstanceUID);
      const last = synced[StudyInstanceUID];
      if (last?.kosUid === inst.SOPInstanceUID) continue;
      if (last && time <= last.time) continue;
      if (current && current.time >= time) continue;
      pending.set(StudyInstanceUID, { kosUid: inst.SOPInstanceUID, time, refs: readKeyObjectSelection(inst) });
    }
  };

  /** Files of this device have other ids in every visit: flags kept from an earlier one follow their file. */
  const follow = () => {
    const sets = displaySetService.getActiveDisplaySets();
    const found = new Map<KeyImage, Partial<KeyImage>>();
    for (const k of keyImageStore.list().filter(k => isLocal(k.imageId))) {
      const place = placeOf(sets, k.seriesInstanceUid, k.sopInstanceUid, k.frame ?? frameOf(k.imageId));
      if (place && place.imageId !== k.imageId) found.set(k, { imageId: place.imageId, imageIndex: place.index, displaySetInstanceUID: place.ds.displaySetInstanceUID });
    }
    keyImageStore.relocate(found);
  };

  const resolve = () => {
    follow();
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
        const place = placeOf(displaySetService.getActiveDisplaySets(), r.seriesInstanceUid, r.sopInstanceUid, r.frameNumber);
        if (!place) continue; // referenced image no longer in the archive
        const { instance: img, index } = place;
        entries.push({
          imageId: place.imageId,
          imageIndex: index,
          ...(place.frame ? { frame: place.frame } : {}),
          displaySetInstanceUID: place.ds.displaySetInstanceUID,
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
      setSynced(studyUid, p.kosUid, p.time, p.refs);
    }
  };

  const subs = [
    DicomMetadataStore.subscribe(DicomMetadataStore.EVENTS.INSTANCES_ADDED, ({ StudyInstanceUID, SeriesInstanceUID }) => {
      consider(StudyInstanceUID, SeriesInstanceUID);
      resolve();
    }),
    displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, resolve),
    // Flagged in another window, where the same file has another id.
    { unsubscribe: keyImageStore.subscribe(follow) },
  ];
  // Series already in the store (e.g. the study was opened earlier in this session).
  DicomMetadataStore.getStudyInstanceUIDs?.().forEach((studyUid: string) =>
    DicomMetadataStore.getStudy(studyUid)?.series?.forEach((s: any) => consider(studyUid, s.SeriesInstanceUID))
  );
  resolve();
  return () => subs.forEach(s => s.unsubscribe());
}
