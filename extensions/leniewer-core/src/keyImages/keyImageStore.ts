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

const sameImage = (a: Pick<KeyImage, 'sopInstanceUid' | 'imageId'>, b: Pick<KeyImage, 'sopInstanceUid' | 'imageId'>) =>
  a.imageId === b.imageId;

export const keyImageStore = {
  list: (studyUids?: string[]) =>
    studyUids ? items.filter(k => studyUids.includes(k.studyInstanceUid)) : items,
  has: (imageId?: string) => !!imageId && items.some(k => k.imageId === imageId),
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
  remove(imageId: string) {
    commit(items.filter(k => k.imageId !== imageId));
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
