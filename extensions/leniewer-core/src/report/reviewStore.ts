import type { Press } from './reviewNotes';

/** The report under review, fixed when it opens, and the button to start on. */
export type Review = { studyUid: string; focus?: Press };

let review: Review | null = null;
const listeners = new Set<() => void>();
const set = (next: Review | null) => {
  review = next;
  listeners.forEach(l => l());
};

export const reviewStore = {
  get: () => review,
  open(studyUid: string, focus?: Press) {
    set({ studyUid: review?.studyUid ?? studyUid, focus });
  },
  close: () => set(null),
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};
