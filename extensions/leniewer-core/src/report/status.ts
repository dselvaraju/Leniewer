import type { StudyRelation } from '../worklist/patientMatch';
import type { StudyReport } from './reportStore';

/** What a stored report holds besides its text: its measurement lines, and its key images by file and frame. */
export type Held = { lines: string[]; images: string[] };
export type Stored = Held & {
  /** Saved in this opening of the study, whose findings are therefore all still here, or were taken away. */
  here: boolean;
};

export type ReportStatus = 'empty' | 'draft' | 'changed' | 'saved' | 'final';

export const STATUS_TEXT: Record<ReportStatus, string> = {
  empty: '',
  draft: 'Draft on this workstation. Not saved to the archive.',
  changed: 'Changed since the last save.',
  saved: 'Saved to the archive as preliminary.',
  // Leniewer has no signing yet: a final report is complete but unverified.
  final: 'Saved to the archive as final (not signed).',
};
export const NO_REPORTS_HERE = 'Kept on this workstation. This archive does not accept reports.';

/** A report of the study in the archive that is not the one shown here. */
export type OtherReport = { final: boolean; date?: string; time?: string };
export const otherReportText = ({ final, date, time }: OtherReport, when: (date?: string, time?: string) => string, status: ReportStatus) =>
  `The archive has another ${final ? 'final' : 'preliminary'} report of this study${when(date, time) ? `, dated ${when(date, time)}` : ''}. It is not shown${status === 'draft' || status === 'changed' ? ', as there is unsaved text on this workstation' : ' here'}.`;

/** What the saved report holds and the report here does not: lines and how many key images. 'unknown': it was not read here. */
export type NotOpen = { lines: string[]; images: number } | 'unknown';

const some = (n: number, what: string) => (n ? [`${n} ${what}${n === 1 ? '' : 's'}`] : []);

/** "The saved report has 1 finding and 2 key images that are not open here." Empty when all of it is here, or that is not known. */
export function notOpenText(notOpen: NotOpen, printed = false): string {
  if (notOpen === 'unknown') return '';
  const { lines, images } = notOpen;
  const n = lines.length + images;
  if (!n) return '';
  const be = printed ? ['was', 'were'] : ['is', 'are'];
  return `The saved report has ${[...some(lines.length, 'finding'), ...some(images, 'key image')].join(' and ')} that ${be[n === 1 ? 0 : 1]} not open ${printed ? 'when this was printed' : 'here'}.`;
}
export const leavesOutText = (notOpen: NotOpen) =>
  notOpen !== 'unknown' && notOpen.lines.length + notOpen.images === 1 ? 'Saving again leaves it out.' : 'Saving again leaves them out.';

/** The entries of `a` that are not in `b`; each entry of `b` stands for one. */
export function notIn(a: string[], b: string[]): string[] {
  const left = [...b];
  return a.filter(entry => {
    const at = left.indexOf(entry);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

export const textOf = (r: Pick<StudyReport, 'findings' | 'impression'>) => `${r.findings}\u0000${r.impression}`;
const same = (a: string[], b: string[]) => !notIn(a, b).length && !notIn(b, a).length;

/**
 * draft: nothing saved; changed: not what was last saved; saved / final.
 * Findings are lost when a study is closed, so one that is missing is a change
 * only where it was saved in this opening. `images` are all that are flagged,
 * `written` those that a report can name now.
 */
export function statusOf(report: StudyReport, now: Held & { written?: string[] }, stored?: Stored): ReportStatus {
  if (!report.savedSrUid) return report.findings.trim() || report.impression.trim() ? 'draft' : 'empty';
  const lines = stored?.lines ?? [];
  const changed =
    report.savedText !== textOf(report) ||
    notIn(now.lines, lines).length > 0 ||
    (stored?.here && notIn(lines, now.lines).length > 0) ||
    (stored && notIn(now.written ?? [], stored.images).length > 0) ||
    (report.savedImages ? !same(now.images, report.savedImages) : !!stored && notIn(now.images, stored.images).length > 0);
  if (changed) return 'changed';
  return report.savedFinal ? 'final' : 'saved';
}

export type LeftOutReason = 'otherStudy' | 'hidden' | 'plane' | 'noValue' | 'noDetails';
type Left = { what: 'finding' | 'keyImage'; reason: LeftOutReason; relation?: StudyRelation; studyDate?: string };

const ON_STUDY: Record<StudyRelation, string> = {
  current: 'on the current study',
  prior: 'on the prior',
  newer: 'on the newer study',
  'same-day': 'on the study of the same day',
  undated: 'on a study without a known order',
  unconfirmed: 'on a study whose patient is not confirmed',
  different: 'on a study of another patient',
  unknown: 'on another study',
};
const BECAUSE: Record<Exclude<LeftOutReason, 'otherStudy'>, string> = {
  hidden: 'hidden',
  plane: 'drawn on a plane',
  noValue: 'without a value',
  noDetails: 'without image details',
};

/** "2 on the prior of 12 Mar 2026, 1 hidden". Empty when nothing is left out. */
export function leftOutText(leftOut: Left[], formatDate: (d: string) => string): string {
  const counts = new Map<string, number>();
  for (const { what, reason, relation, studyDate } of leftOut) {
    const why = reason === 'otherStudy' ? `${ON_STUDY[relation ?? 'unknown']}${studyDate ? ` of ${formatDate(studyDate)}` : ''}` : BECAUSE[reason];
    const words = what === 'keyImage' ? `key image ${why}` : why;
    counts.set(words, (counts.get(words) ?? 0) + 1);
  }
  return [...counts].map(([words, n]) => `${n} ${n > 1 ? words.replace('key image', 'key images') : words}`).join(', ');
}
