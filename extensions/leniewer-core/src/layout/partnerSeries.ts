import { samePlane, Vec } from '../scroll/places';

/** What a series is chosen by. */
export type Candidate = { uid: string; modality?: string; /** Side and view of a mammogram, view of an X-ray. */ view?: string; /** Part of the body, for an X-ray. */ body?: string; normal?: Vec; description?: string; thickness?: number; images: number };

const words = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Both files name a part of the body, and not the same one. "Chest" and "Chest PA" are one. */
const otherPart = (a?: string, b?: string) => !!words(a) && !!words(b) && !words(a).includes(words(b)) && !words(b).includes(words(a));

/** The series of the prior that goes beside one of the current study: same modality and plane, then the same name, then the nearest thickness. */
export function partnerSeries(of: Candidate, among: Candidate[]): string | undefined {
  const fits = among.filter(c => c.modality === of.modality && c.images > 0 && (!c.view || !of.view || c.view === of.view) && !otherPart(c.body, of.body) && (!c.normal || !of.normal || samePlane(c.normal, of.normal)));
  const far = (c: Candidate) => (c.thickness && of.thickness ? Math.abs(c.thickness - of.thickness) : Infinity);
  const named = (c: Candidate) => Number(!!words(of.description) && words(c.description) === words(of.description));
  // A scout of two images is no partner for a stack.
  const stack = (c: Candidate) => Number(c.images > 1 === of.images > 1);
  return [...fits].sort((a, b) => stack(b) - stack(a) || named(b) - named(a) || (far(a) === far(b) ? 0 : far(a) - far(b)) || b.images - a.images)[0]?.uid;
}
