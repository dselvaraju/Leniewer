import type { Found, WorklistStudy } from './archiveSearch';

export type Headline = { first: string; count?: number; second: string; warn?: boolean; action?: 'again' | 'clear' | 'all' };
const studies = (n: number) => `${n} ${n === 1 ? 'study' : 'studies'}`;

/** What the list says about itself. A search under way or a failure is never shown as a number. */
export function headline(o: Pick<Found, 'limited' | 'failed'> & {
  searching: boolean;
  error: string | null;
  /** All that was found, and how many of them were not opened here. */
  found: number;
  unopened: number;
  unopenedOnly: boolean;
  archive: string;
  /** The search and filters in words; '' when there are none. */
  asked: string;
}): Headline {
  if (o.searching) return { first: 'Searching', second: `Looking in ${o.archive}` };
  if (o.error) return { first: 'The archive did not answer', second: o.error, warn: true, action: 'again' };
  const doubts = [
    o.failed.length > 0 && `The search by ${o.failed.join(' and ')} failed. A study may be missing.`,
    o.limited && 'There may be more, and newer ones may be missing. Narrow the dates or the search.',
  ].filter(Boolean).join(' ');
  const listed = o.unopenedOnly ? o.unopened : o.found;
  if (doubts) return { first: listed ? `${studies(listed)}${o.limited ? ' shown' : ''}` : 'No studies found', second: doubts, warn: true, action: o.failed.length ? 'again' : undefined };
  if (!o.found) return o.asked ? { first: 'No studies found', second: `For ${o.asked}.`, action: 'clear' } : { first: 'No studies yet', second: `Send studies to ${o.archive}, or open files from this computer.` };
  if (o.unopenedOnly) return o.unopened ? { first: `${o.unopened} not yet opened here`, second: `Of ${studies(o.found)}` } : { first: 'Nothing left unopened here', second: `Of ${studies(o.found)}.`, action: 'all' };
  return { first: studies(o.found), ...(o.unopened ? { count: o.unopened, second: 'not yet opened here' } : { second: 'All opened here' }) };
}

export type SortBy = 'newest' | 'oldest' | 'name' | 'name-down' | 'modality' | 'modality-down';
export const SORTS: { id: SortBy; label: string }[] = [
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'name', label: 'Name A to Z' },
  { id: 'name-down', label: 'Name Z to A' },
  { id: 'modality', label: 'Modality' },
];

/** Blank values last either way; the same order every time. */
export function sortStudies(list: WorklistStudy[], by: SortBy): WorklistStudy[] {
  const [value, down]: [(s: WorklistStudy) => string, boolean] = {
    newest: [(s: WorklistStudy) => s.date, true] as const,
    oldest: [(s: WorklistStudy) => s.date, false] as const,
    name: [(s: WorklistStudy) => s.patientName.toUpperCase(), false] as const,
    'name-down': [(s: WorklistStudy) => s.patientName.toUpperCase(), true] as const,
    modality: [(s: WorklistStudy) => s.modalities, false] as const,
    'modality-down': [(s: WorklistStudy) => s.modalities, true] as const,
  }[by] as [(s: WorklistStudy) => string, boolean];
  const compare = (a: string, b: string) => (a === b ? 0 : !a ? 1 : !b ? -1 : (down ? -1 : 1) * a.localeCompare(b));
  const late = by === 'oldest' ? 1 : -1;
  return [...list].sort(
    (a, b) =>
      compare(value(a), value(b)) ||
      late * a.date.localeCompare(b.date) ||
      late * a.time.localeCompare(b.time) ||
      a.patientName.localeCompare(b.patientName) ||
      a.studyInstanceUid.localeCompare(b.studyInstanceUid)
  );
}
