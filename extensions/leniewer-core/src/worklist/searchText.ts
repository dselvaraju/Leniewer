/** What a reader typed, as questions for the archive and as a check of its answers. */
type Listed = { patientName: string; mrn: string; accession: string; description: string; date: string; modalities: string; study: { name?: unknown } };
export type Asked = { what: string; params: Record<string, unknown> };

/** Shorter texts are in too many IDs and descriptions to look for them anywhere but as a whole. */
const ANYWHERE = 3;

/** Without the signs that mean "anything" to an archive. */
export const cleanText = (text: string): string => text.replace(/[*?\\]/g, '').trim();
export const wordsOf = (text: string): string[] => [...new Set(cleanText(text).split(/[\s,^=&]+/).filter(Boolean))].sort((a, b) => b.length - a.length);
const LETTERS: Record<string, string> = { ł: 'l', ø: 'o', đ: 'd', ß: 'ss', æ: 'ae', œ: 'oe' };
export const plain = (value: unknown): string => `${value ?? ''}`.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().replace(/[łøđßæœ]/g, l => LETTERS[l]);

/** ID, accession, name and description are asked for one by one: an archive wants all of one question to fit. */
export function questionsFor(text: string): Asked[] {
  const all = cleanText(text);
  if (!/[\p{L}\p{N}]/u.test(all)) return [];
  const anywhere = all.length >= ANYWHERE;
  // The two longest words in either order; the others are checked in the answer.
  const [a, b] = wordsOf(all);
  const names = !a ? [] : b ? [`${a}*${b}`, `${b}*${a}`] : [a];
  return [
    { what: 'ID', params: { patientId: all, disableWildcard: !anywhere } },
    { what: 'accession', params: { accessionNumber: all, disableWildcard: !anywhere } },
    ...[...new Set(names)].map(patientName => ({ what: 'name', params: { patientName, disableWildcard: false } })),
    ...(anywhere ? [{ what: 'description', params: { studyDescription: all, disableWildcard: false } }] : []),
  ];
}

/** Every name group of a study, in one line. */
function namesOf(s: Listed): string {
  const name = s.study.name as any;
  return [s.patientName, ...(name && typeof name === 'object' ? Object.values(name) : [name])].map(plain).join(' ');
}

/** Whether a name holds the words typed, in any order; `from` the third, for a name that the archive found by the first two. */
export const nameFits = (s: Listed, text: string, from = 0): boolean => {
  const names = namesOf(s);
  const words = wordsOf(text);
  return words.length > 0 && words.slice(from).every(w => names.includes(plain(w)));
};

/** Whether a study is what was asked for, for an archive that can't search itself: open files, or the static demo. */
export function fits(s: Listed, text: string, range: { startDate?: string; endDate?: string }): boolean {
  if (range.startDate && !(s.date >= range.startDate && s.date <= (range.endDate ?? '99999999'))) return false;
  const all = plain(cleanText(text));
  if (!all) return true;
  if (!/[\p{L}\p{N}]/u.test(all)) return false;
  const ids = [s.mrn, s.accession].map(plain);
  if (all.length < ANYWHERE) return ids.includes(all) || nameFits(s, text);
  return [...ids, plain(s.description)].some(v => v.includes(all)) || nameFits(s, text);
}

/** A study that does not state its modalities is not left out: it may have the one wanted. */
export const hasModality = (s: Listed, wanted: string[]): boolean => !wanted.length || !s.modalities || s.modalities.split(/[\\/,\s]+/).some(m => wanted.includes(m));
