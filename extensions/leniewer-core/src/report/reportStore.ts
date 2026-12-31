import { textOf } from './status';

/**
 * The reader's report per study: findings and impression text, kept on this
 * workstation as a draft until saved to the archive (see reportSync.ts).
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

type Saved = Required<Pick<StudyReport, 'findings' | 'impression'>> & { srUid: string; at: number; final: boolean; images?: string[] };

const KEY = 'leniewer.reports.v1';
const MAX_STUDIES = 200;
const listeners = new Set<() => void>();
let reports: Record<string, StudyReport> = load();
let version = 0;
/** Studies whose report is on its way to the archive, and as what. */
const saving = new Map<string, 'draft' | 'final'>();

function load(): Record<string, StudyReport> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

function changed() {
  version += 1;
  listeners.forEach(l => l());
}

function commit(next: Record<string, StudyReport>) {
  const entries = Object.values(next).sort((a, b) => a.updatedAt - b.updatedAt);
  reports = Object.fromEntries(entries.slice(-MAX_STUDIES).map(r => [r.studyInstanceUid, r]));
  try {
    localStorage.setItem(KEY, JSON.stringify(reports));
  } catch {
    /* storage full or private mode: keep in memory */
  }
  changed();
}

export const reportStore = {
  get(studyUid: string): StudyReport {
    return reports[studyUid] ?? { studyInstanceUid: studyUid, findings: '', impression: '', updatedAt: 0 };
  },
  edit(studyUid: string, change: Partial<Pick<StudyReport, 'findings' | 'impression'>>) {
    commit({ ...reports, [studyUid]: { ...this.get(studyUid), ...change, updatedAt: Date.now() } });
  },
  /** `saved` is what was sent or read, which need not be what is here by now. `take`: it replaces the text here. */
  markSaved(studyUid: string, saved: Saved, take = false) {
    const r = this.get(studyUid);
    commit({
      ...reports,
      [studyUid]: {
        ...r,
        ...(take ? { findings: saved.findings, impression: saved.impression } : {}),
        updatedAt: r.updatedAt || saved.at,
        savedSrUid: saved.srUid,
        savedAt: saved.at,
        savedFinal: saved.final,
        savedText: textOf(saved),
        savedImages: saved.images,
      },
    });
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
