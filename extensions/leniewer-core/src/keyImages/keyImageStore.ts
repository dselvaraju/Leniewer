import { metaData } from '@cornerstonejs/core';
import { studyStorage } from '../saving/studyStorage';
import { frameOf, isLocal, pictureKey } from './frames';

/**
 * Key images flagged by the reader, per study. Kept on this workstation
 * (localStorage) and saved to the archive as a DICOM Key Object Selection
 * on request (see keyImageSync.ts).
 */
export interface KeyImage {
  imageId: string;
  studyInstanceUid: string;
  seriesInstanceUid: string;
  sopInstanceUid: string;
  displaySetInstanceUID: string;
  imageIndex: number;
  /** For a file of many frames, the one flagged, from 1. */
  frame?: number;
  instanceNumber?: number;
  seriesDescription?: string;
  seriesNumber?: number;
  modality?: string;
  studyDate?: string;
  flaggedAt: string;
}

/** Oldest flags of a study are dropped beyond this, so storage never grows without bound. */
const MAX_ITEMS = 500;
/** One that names an image: a damaged entry must not stop a study from opening. */
const whole = (k?: KeyImage) => !!k && [k.imageId, k.studyInstanceUid, k.sopInstanceUid].every(v => typeof v === 'string');
const kept = studyStorage<KeyImage[]>('leniewer.keyImages.v2', 200, all => Math.max(0, ...all.map(k => Date.parse(k.flaggedAt) || 0)), all => (Array.isArray(all) ? all.filter(whole) : undefined));
const listeners = new Set<() => void>();
/** Files of this device have other ids in every visit, and in every window. */
const places = new Map<string, Partial<KeyImage>>();
const byStudy = new Map<string, KeyImage[]>();
let items: KeyImage[] = [];
/** Studies whose flags the browser did not keep: this window's are the ones to go by. */
const onlyHere = new Set<string>();
let version = 0;

const placeKey = (k: KeyImage) => `${k.studyInstanceUid} ${k.seriesInstanceUid} ${keyOf(k)}`;
const placed = () => [...byStudy.values()].flat().map(k => (places.has(placeKey(k)) ? { ...k, ...places.get(placeKey(k)) } : k));

function changed() {
  items = placed();
  version += 1;
  listeners.forEach(l => l());
}

/** Changes the flags of a study as they are stored now, which another window may have changed since. */
function update(studyUid: string, change: (now: KeyImage[]) => KeyImage[]) {
  const now = change((onlyHere.has(studyUid) ? undefined : kept.read(studyUid)) ?? byStudy.get(studyUid) ?? []).slice(-MAX_ITEMS);
  byStudy.set(studyUid, now);
  if (kept.write(studyUid, now)) onlyHere.delete(studyUid);
  else onlyHere.add(studyUid);
}

type Picture = Pick<KeyImage, 'sopInstanceUid' | 'imageId' | 'frame'>;

const keyOf = (k: Picture) => pictureKey(k.sopInstanceUid, k.frame ?? frameOf(k.imageId));
const sameImage = (a: Picture, b: Picture) => keyOf(a) === keyOf(b);

/** The picture an id of a file on this device stands for in this visit. */
const localKey = (imageId: string) => pictureKey(metaData.get('instance', imageId)?.SOPInstanceUID, frameOf(imageId));

function isFlagged(imageId?: string): boolean {
  if (!imageId || !items.length) return false;
  if (!isLocal(imageId)) return items.some(k => k.imageId === imageId);
  const key = localKey(imageId);
  return items.some(k => keyOf(k) === key);
}

export const keyImageStore = {
  list: (studyUids?: string[]) =>
    studyUids ? items.filter(k => studyUids.includes(k.studyInstanceUid)) : items,
  has: isFlagged,
  find: (picture: Picture) => items.find(k => sameImage(k, picture)),
  /** Adds the image, or removes it if already flagged. Returns true when now flagged. */
  toggle(entry: KeyImage): boolean {
    const was = items.some(k => sameImage(k, entry));
    update(entry.studyInstanceUid, now => [...now.filter(k => !sameImage(k, entry)), ...(was ? [] : [entry])]);
    changed();
    return !was;
  },
  /** Adds entries that are not flagged yet (e.g. read from the archive). */
  add(entries: KeyImage[]) {
    for (const studyUid of new Set(entries.map(e => e.studyInstanceUid))) {
      update(studyUid, now => [...now, ...entries.filter(e => e.studyInstanceUid === studyUid && !now.some(k => sameImage(k, e)))]);
    }
    if (entries.length) changed();
  },
  remove(picture: Picture) {
    items.filter(k => sameImage(k, picture)).forEach(k => update(k.studyInstanceUid, now => now.filter(o => !sameImage(o, picture))));
    changed();
  },
  /** What these pictures are called in this window, in this visit. */
  relocate(found: Map<KeyImage, Partial<KeyImage>>) {
    if (!found.size) return;
    found.forEach((place, k) => places.set(placeKey(k), place));
    changed();
  },
  catchUp,
  clear(studyUids: string[]) {
    studyUids.forEach(uid => update(uid, () => []));
    changed();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getVersion: () => version,
};

kept.takeOver<KeyImage[]>('leniewer.keyImages.v1', old =>
  [...new Set(old.filter(whole).map(k => k.studyInstanceUid))]
    .map(uid => {
      const own = old.filter(k => whole(k) && k.studyInstanceUid === uid);
      if (kept.read(uid) || kept.write(uid, own)) return true;
      byStudy.set(uid, own);
      onlyHere.add(uid);
      return false;
    })
    .every(Boolean)
);
function catchUp() {
  kept.studies().filter(uid => !onlyHere.has(uid)).forEach(uid => byStudy.set(uid, kept.read(uid) ?? []));
  const before = JSON.stringify(items);
  items = placed();
  if (JSON.stringify(items) !== before) changed();
}
catchUp();
kept.follow((studyUid, now) => {
  // What the browser did not keep is known to this window only.
  if (onlyHere.has(studyUid)) return;
  byStudy.set(studyUid, now);
  changed();
}, catchUp);
