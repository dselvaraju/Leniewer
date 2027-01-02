import { studyStorage } from '../saving/studyStorage';
import { choose, Draft, dropAside, merge, NOTHING, shownIn, soundDraft, Text, textsIn, together, Version, write } from './drafts';
import { textOf } from './status';

const EMPTY: Text = { findings: '', impression: '' };

/**
 * The reader's report per study: findings and impression text, kept on this
 * workstation as a draft until saved to the archive (see reportSync.ts). Every
 * window of this browser shows the same draft (see drafts.ts).
 */
export interface StudyReport {
  studyInstanceUid: string;
  findings: string;
  impression: string;
  /** Last local edit (ms since epoch). */
  updatedAt: number;
  /** The archived report SR this text matches, if any. */
  savedSrUid?: string;
  /** When that SR was written (ms since epoch, UTC). */
  savedAt?: number;
  /** Whether the archived SR was marked final. */
  savedFinal?: boolean;
  /** findings + impression as they were saved, to tell whether there are changes. */
  savedText?: string;
  /** The key images as they were when it was saved from here, by file and frame. */
  savedImages?: string[];
}

type Saving = Text & { srUid: string; at: number; final: boolean; images?: string[]; /** What was put aside when saving began, which goes now. */ done?: Text[] };

const kept = studyStorage<Draft>('leniewer.report.v2', 200, draft => Math.max(...draft.versions.map(v => v.at), draft.saved?.at ?? 0), soundDraft);
/** This window, by when it was opened. */
const ME = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const listeners = new Set<() => void>();
/** As this window shows them. */
const drafts = new Map<string, Draft>();
/** Texts that the browser did not keep: they live in this window only. */
const onlyHere = new Set<string>();
/** When another window last changed the text shown here. */
const news = new Map<string, number>();
let version = 0;
/** While letters are being put together, or keys follow each other, what other windows write waits. */
let held = false;
let typing = 0;
const TYPING_MS = 800;
const waiting = new Set<string>();
/** Studies whose report is on its way to the archive, and as what. */
const saving = new Map<string, 'draft' | 'final'>();

function changed() {
  version += 1;
  listeners.forEach(l => l());
}

function draftOf(studyUid: string): Draft {
  if (!drafts.has(studyUid)) drafts.set(studyUid, kept.read(studyUid) ?? NOTHING);
  return drafts.get(studyUid)!;
}

/** Puts `draft` together with what is stored by now, and keeps the result. */
function commit(studyUid: string, draft: Draft) {
  const stored = kept.read(studyUid) ?? NOTHING;
  const now = merge(draft, stored);
  const isKept = JSON.stringify(now) === JSON.stringify(stored) || kept.write(studyUid, now);
  if (isKept) onlyHere.delete(studyUid);
  else onlyHere.add(studyUid);
  if (held || typing) {
    drafts.set(studyUid, draft);
    waiting.add(studyUid);
  } else {
    const before = shownIn(draft, ME);
    const after = shownIn(now, ME);
    if (after && after.window !== ME && textOf(after) !== textOf(before ?? EMPTY)) news.set(studyUid, after.at);
    drafts.set(studyUid, now);
  }
  changed();
}

function release() {
  if (held) return;
  const due = [...waiting];
  waiting.clear();
  due.forEach(studyUid => commit(studyUid, draftOf(studyUid)));
}
/** The keys have come to rest. */
function settle() {
  window.clearTimeout(typing);
  typing = 0;
  release();
}

/** Takes up what other windows stored, also where the news of it did not come. */
function catchUp(studyUid: string) {
  if (!drafts.has(studyUid)) return;
  const stored = kept.read(studyUid);
  const mine = drafts.get(studyUid)!;
  if (stored && JSON.stringify(stored) !== JSON.stringify(mine)) commit(studyUid, mine);
}

kept.follow(catchUp, () => [...drafts.keys()].forEach(catchUp));
// Drafts of an earlier Leniewer, whose windows wrote those of all studies at once. One that is still open can't undo newer ones.
kept.takeOver<Record<string, StudyReport>>('leniewer.reports.v1', old =>
  Object.entries(old).filter(([, r]) => r).map(([studyUid, r]) => {
    const at = Number(r.updatedAt) || 1;
    const draft: Draft = {
      versions: [{ findings: r.findings ?? '', impression: r.impression ?? '', window: 'v1', n: at, at }],
      seen: { v1: at },
      ...(r.savedSrUid ? { saved: { n: 0, srUid: r.savedSrUid, at: r.savedAt ?? 0, final: !!r.savedFinal, text: r.savedText ?? '', images: r.savedImages } } : {}),
    };
    const now = merge(draft, kept.read(studyUid) ?? NOTHING);
    if (kept.write(studyUid, now)) return true;
    // No room: it is shown all the same, and said to be in this window only.
    drafts.set(studyUid, now);
    onlyHere.add(studyUid);
    return false;
  }).every(Boolean)
);

export const reportStore = {
  get(studyUid: string): StudyReport {
    const draft = draftOf(studyUid);
    const { findings = '', impression = '', at = 0 } = shownIn(draft, ME) ?? {};
    const { saved } = draft;
    return {
      studyInstanceUid: studyUid,
      findings,
      impression,
      updatedAt: at,
      ...(saved ? { savedSrUid: saved.srUid, savedAt: saved.at, savedFinal: saved.final, savedText: saved.text, savedImages: saved.images } : {}),
    };
  },
  edit(studyUid: string, change: Partial<Text>) {
    const { findings, impression } = this.get(studyUid);
    news.delete(studyUid);
    window.clearTimeout(typing);
    typing = window.setTimeout(settle, TYPING_MS);
    commit(studyUid, write(draftOf(studyUid), ME, { findings, impression, ...change }, Date.now()));
  },
  /** Texts written in two windows without knowing of each other, oldest first; empty when there is one. `mine`: of this window. */
  texts(studyUid: string): (Version & { mine: boolean })[] {
    const texts = textsIn(draftOf(studyUid));
    return texts.length > 1 ? texts.map(v => ({ ...v, mine: v.window === ME })) : [];
  },
  /** The reader's choice between them, made of the texts `used`. All others are put aside. */
  choose(studyUid: string, text: Text, used: Text[] = []) {
    this.catchUp(studyUid);
    news.delete(studyUid);
    commit(studyUid, choose(draftOf(studyUid), ME, text, Date.now(), used));
  },
  /** The texts put aside, until the report is saved. */
  aside: (studyUid: string): Text[] => shownIn(draftOf(studyUid), ME)?.aside ?? [],
  /** Shows what was put aside. The text here takes its place. */
  bringBack(studyUid: string) {
    settle();
    const aside = this.aside(studyUid);
    if (aside.length) this.choose(studyUid, together(aside), aside);
  },
  /** When another window changed the text shown here, if nothing was typed here since. */
  changedElsewhere: (studyUid: string) => news.get(studyUid),
  /** The browser did not keep the text. */
  onlyHere: (studyUid: string) => onlyHere.has(studyUid),
  /** All that other windows stored, before something is done with the text. */
  catchUp(studyUid: string) {
    settle();
    catchUp(studyUid);
  },
  /** Letters are being put together here: until they are, the text must not change under the reader. */
  hold(on: boolean) {
    held = on;
    if (!on && !typing) release();
  },
  /** `saved` is what was sent or read, which need not be what is here by now. `take`: it replaces the text here. */
  markSaved(studyUid: string, { srUid, at, final, images, done = [], ...text }: Saving, take = false) {
    if (take) this.catchUp(studyUid);
    let draft = draftOf(studyUid);
    const shown = shownIn(draft, ME);
    if (take && textOf(shown ?? EMPTY) !== textOf(text)) {
      // What the archive has needs no keeping here; unsaved text is put aside.
      const saved = draft.versions.filter(v => textOf(v) === draft.saved?.text);
      draft = choose(draft, ME, text, shown?.at || at, saved);
    } else draft = dropAside(draft, ME, done);
    news.delete(studyUid);
    commit(studyUid, { ...draft, saved: { n: (draft.saved?.n ?? 0) + 1, srUid, at, final, text: textOf(text), images } });
  },
  /** Has whoever listens look again. */
  touch: changed,
  saving: (studyUid: string) => saving.get(studyUid),
  /** One save at a time for a study: undefined while one runs, else what ends this one. */
  startSaving(studyUid: string, as: 'draft' | 'final'): (() => void) | undefined {
    if (saving.has(studyUid)) return undefined;
    saving.set(studyUid, as);
    changed();
    return () => {
      saving.delete(studyUid);
      changed();
    };
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getVersion: () => version,
};
