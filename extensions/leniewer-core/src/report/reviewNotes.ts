import type { StudyRelation } from '../worklist/patientMatch';
import { leavesOutText, NotOpen, notOpenText, ReportStatus } from './status';

export type Press = 'save' | 'final' | 'print';
export type ReviewNote = { id: string; text: string; lines?: string[]; blocks?: Press[] };

export type ReviewFacts = {
  /** The reported study is open. */
  open: boolean;
  canSave: boolean;
  /** Why the report of a study that names two people is not saved. */
  refused?: string;
  /** Written differently in two windows: nothing goes out until the reader chose. */
  twoTexts?: boolean;
  findings: string;
  impression: string;
  status: ReportStatus;
  /** What was last saved is a final report. */
  savedFinal?: boolean;
  /** The versions of the patient's details where series differ, the one to be written first. */
  versions: string[];
  /** Series that were not checked for them. */
  unchecked: string[];
  /** The other open studies, their dates in words. */
  others: { relation: StudyRelation; date: string }[];
  /** What of the saved report is not open. */
  notOpen: NotOpen;
  /** What to say of another report in the archive that is not shown. */
  otherReport?: string;
  keyImagesNotSaved: number;
};

/** What to look at before finishing a report, what blocks first, and which presses are blocked. */
export function reviewNotes(f: ReviewFacts): { notes: ReviewNote[]; blocked: Press[] } {
  const written = [f.findings, f.impression].map(t => !!t.trim());
  const studyOf = (date: string) => (date ? `the study of ${date}` : 'a study without a date');
  const all: (ReviewNote | false)[] = !f.open
    ? [{ id: 'study', text: 'The study of this report is not open.', blocks: ['save', 'final', 'print'] }]
    : [
        !!f.twoTexts && { id: 'twoTexts', text: 'This report was changed in two windows. Both texts are kept. Choose one before saving or printing.', blocks: ['save', 'final', 'print'] },
        !!f.refused && { id: 'people', text: f.canSave ? f.refused : 'More than one patient in this study. Check whose report this is.', blocks: ['save', 'final'] },
        f.canSave && !written.some(Boolean) && { id: 'text', text: 'Write findings or an impression first.', blocks: ['save', 'final'] },
        f.canSave && f.status === 'changed' && !!f.savedFinal && {
          id: 'final',
          text: 'This report was marked final. Mark final saves a new final version; the earlier one stays in the archive.',
          blocks: ['save'],
        },
        !!f.otherReport && { id: 'otherReport', text: `${f.otherReport}${f.canSave ? ' Saving adds a second report beside it.' : ''}` },
        written[0] && !written[1] && { id: 'impression', text: 'Impression is empty.' },
        !written[0] && written[1] && { id: 'findings', text: 'Findings text is empty.' },
        f.versions.length > 0 && {
          id: 'details',
          text: `Patient details differ between series. The report ${f.canSave ? 'will be saved' : 'is printed'} as: ${f.versions[0]}. Other series say:`,
          lines: f.versions.slice(1),
        },
        ...f.unchecked.map(text => ({ id: 'unchecked', text: `${text} A saved report may be missing.` })),
        ...f.others.flatMap(({ relation, date }) =>
          relation === 'different'
            ? [{ id: 'other', text: `Multiple patients: ${studyOf(date)} is another patient's. Nothing of it is in this report.` }]
            : relation === 'unconfirmed'
              ? [{ id: 'other', text: `Patient not confirmed: ${studyOf(date)}. Nothing of it is in this report.` }]
              : []
        ),
        f.notOpen === 'unknown'
          ? {
              id: 'lost',
              text: `The saved report was not read here: it is still loading, or did not load. ${f.canSave ? 'Saving again or printing' : 'Printing'} may leave out findings and key images that it has.`,
            }
          : !!notOpenText(f.notOpen) && {
              id: 'lost',
              text: [notOpenText(f.notOpen), f.canSave && leavesOutText(f.notOpen), 'A print says so too.'].filter(Boolean).join(' '),
              lines: f.notOpen.lines,
            },
        f.canSave && f.keyImagesNotSaved > 0 && {
          id: 'keyImages',
          text: `${f.keyImagesNotSaved === 1 ? '1 key image is' : `${f.keyImagesNotSaved} key images are`} named in this report but not saved to the archive as ${f.keyImagesNotSaved === 1 ? 'a key image' : 'key images'}.`,
        },
      ];
  const notes = all.filter((n): n is ReviewNote => !!n).sort((a, b) => Number(!!b.blocks) - Number(!!a.blocks));
  // Saved as final and unchanged: the status says so.
  const done: Press[] = f.status === 'final' ? ['save', 'final'] : [];
  return { notes, blocked: [...new Set([...done, ...notes.flatMap(n => n.blocks ?? [])])] };
}
