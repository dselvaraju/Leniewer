import { metaData } from '@cornerstonejs/core';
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

const KEY = 'leniewer.keyImages.v1';
/** Oldest flags are dropped beyond this, so storage never grows without bound. */
const MAX_ITEMS = 500;
const listeners = new Set<() => void>();
let items: KeyImage[] = load();
let version = 0;

function load(): KeyImage[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

function commit(next: KeyImage[]) {
  items = next.length > MAX_ITEMS ? next.slice(next.length - MAX_ITEMS) : next;
  version += 1;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* storage full or private mode: keep in memory */
  }
  listeners.forEach(l => l());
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
    if (items.some(k => sameImage(k, entry))) {
      commit(items.filter(k => !sameImage(k, entry)));
      return false;
    }
    commit([...items, entry]);
    return true;
  },
  /** Adds entries that are not flagged yet (e.g. read from the archive). */
  add(entries: KeyImage[]) {
    const fresh = entries.filter(e => !items.some(k => sameImage(k, e)));
    if (fresh.length) commit([...items, ...fresh]);
  },
  remove(picture: Picture) {
    commit(items.filter(k => !sameImage(k, picture)));
  },
  /** What these pictures are called in this visit. */
  relocate(found: Map<KeyImage, Partial<KeyImage>>) {
    if (found.size) commit(items.map(k => (found.has(k) ? { ...k, ...found.get(k) } : k)));
  },
  clear(studyUids: string[]) {
    commit(items.filter(k => !studyUids.includes(k.studyInstanceUid)));
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getVersion: () => version,
};
