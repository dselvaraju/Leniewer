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
}

const KEY = 'leniewer.reports.v1';
const MAX_STUDIES = 200;
const listeners = new Set<() => void>();
let reports: Record<string, StudyReport> = load();
let version = 0;

function load(): Record<string, StudyReport> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

function commit(next: Record<string, StudyReport>) {
  const entries = Object.values(next).sort((a, b) => a.updatedAt - b.updatedAt);
  reports = Object.fromEntries(entries.slice(-MAX_STUDIES).map(r => [r.studyInstanceUid, r]));
  version += 1;
  try {
    localStorage.setItem(KEY, JSON.stringify(reports));
  } catch {
    /* storage full or private mode: keep in memory */
  }
  listeners.forEach(l => l());
}

export const textOf = (r: Pick<StudyReport, 'findings' | 'impression'>) => `${r.findings}\u0000${r.impression}`;

export const reportStore = {
  get(studyUid: string): StudyReport {
    return reports[studyUid] ?? { studyInstanceUid: studyUid, findings: '', impression: '', updatedAt: 0 };
  },
  edit(studyUid: string, change: Partial<Pick<StudyReport, 'findings' | 'impression'>>) {
    commit({ ...reports, [studyUid]: { ...this.get(studyUid), ...change, updatedAt: Date.now() } });
  },
  markSaved(studyUid: string, saved: { srUid: string; at: number; final: boolean; findings?: string; impression?: string }) {
    const r = { ...this.get(studyUid) };
    if (saved.findings !== undefined) r.findings = saved.findings;
    if (saved.impression !== undefined) r.impression = saved.impression;
    commit({
      ...reports,
      [studyUid]: {
        ...r,
        updatedAt: r.updatedAt || saved.at,
        savedSrUid: saved.srUid,
        savedAt: saved.at,
        savedFinal: saved.final,
        savedText: textOf(r),
      },
    });
  },
  /** draft: nothing saved; changed: edits since the last save; saved / final. */
  status(studyUid: string): 'empty' | 'draft' | 'changed' | 'saved' | 'final' {
    const r = this.get(studyUid);
    const hasText = !!(r.findings.trim() || r.impression.trim());
    if (!r.savedSrUid) return hasText ? 'draft' : 'empty';
    if (r.savedText !== textOf(r)) return 'changed';
    return r.savedFinal ? 'final' : 'saved';
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  getVersion: () => version,
};
