import { dot, plus, samePlane, Stack, Vec } from './places';

/**
 * What the reader matched: pairs of slices, each pair for itself and for one
 * plane. Nothing is worked out from two pairs, so that a new match never
 * changes another one. In memory only.
 */
type Anchor = { frame: string; normal: Vec; /** The middle of the slice matched. */ point: Vec; index: number; images: number; name: string };
export type Match = { a: Anchor; b: Anchor; /** Those of one press belong together. */ press: object };
export type Matches = Match[];

const fits = (a: Anchor, s: Stack) => a.frame === s.frame && samePlane(a.normal, s.normal);

/** The slices matched between two stacks, in this order. */
function anchors(matches: Matches, s: Stack, t: Stack): [Anchor, Anchor] | undefined {
  for (const { a, b } of matches) {
    if (fits(a, s) && fits(b, t)) return [a, b];
    if (fits(b, s) && fits(a, t)) return [b, a];
  }
  return undefined;
}

/** By what the places of one stack are known in another, if at all. */
export const linkedBy = (matches: Matches, a: Stack, b: Stack): 'position' | 'match' | undefined =>
  a.frame === b.frame ? 'position' : anchors(matches, a, b) ? 'match' : undefined;

/**
 * The place in `to` of a slice of `from`. The same both ways, also for stacks
 * at a small angle to each other: else each change of the leading pane would
 * move the pair a little further.
 */
export function placeIn(matches: Matches, from: Stack, index: number, to: Stack): Vec | undefined {
  const middle = from.middles[index];
  if (!middle) return undefined;
  const turned = dot(from.normal, to.normal) < 0 ? -1 : 1;
  if (from.frame === to.frame) {
    // On one line through the middle of both, half way between their directions.
    const line = plus(from.normal, to.normal, turned);
    const mid = plus(from.centre, plus(to.centre, from.centre, -1), 0.5);
    return plus(mid, line, dot(plus(middle, mid, -1), from.normal) / dot(line, from.normal));
  }
  const pair = anchors(matches, from, to);
  // As far from the slice matched there as here, each across its own slices.
  return pair && plus(pair[1].point, to.normal, turned * dot(plus(middle, pair[0].point, -1), from.normal));
}

/**
 * Which of two slices as near counts: one way the further one, the other way
 * the nearer. Else a pair half a step apart would creep at each change of the
 * leading pane.
 */
export function backAtTie(from: Stack, to: Stack): boolean {
  const key = (s: Stack) => `${s.frame} ${s.centre} ${s.middles.length}`;
  return key(from) < key(to) ? dot(from.normal, to.normal) < 0 : true;
}

export type Shown = { stack: Stack; index: number; /** Whose slice it is, for the words. */ name?: string };

/** The slices shown lie at the same place. The first slice of a frame counts. */
export function match(matches: Matches, shown: Shown[]): Matches {
  const press = {};
  const all = shown
    .filter((s, i) => shown.findIndex(o => o.stack.frame === s.stack.frame) === i)
    .map(({ stack, index, name = '' }): Anchor => ({ frame: stack.frame, normal: stack.normal, point: stack.middles[index], index, images: stack.middles.length, name }));
  const fresh = all.flatMap((a, i) => all.slice(i + 1).flatMap(b => (samePlane(a.normal, b.normal) ? [{ a, b, press }] : [])));
  const same = (x: Anchor, y: Anchor) => x.frame === y.frame && samePlane(x.normal, y.normal);
  // A pair matched anew: what was matched in the same press as before goes with it, as it rested on the same slices.
  const gone = matches.filter(o => fresh.some(f => (same(f.a, o.a) && same(f.b, o.b)) || (same(f.a, o.b) && same(f.b, o.a)))).map(o => o.press);
  return [...fresh, ...matches.filter(o => !gone.includes(o.press))];
}

const between = (m: Match, stacks: Stack[]) => stacks.some(s => fits(m.a, s)) && stacks.some(s => fits(m.b, s));

/** Without those between these series. */
export const forget = (matches: Matches, stacks: Stack[]): Matches => matches.filter(m => !between(m, stacks));

/** The matches between these series in words, one for each press: "current 49 with prior 52". The numbers only where they are those of the series shown. */
export function matchedWords(matches: Matches, stacks: Stack[]): string {
  const isShown = (a: Anchor) =>
    stacks.some(s => fits(a, s) && s.middles.length === a.images && Math.abs(dot(plus(s.middles[a.index], a.point, -1), a.normal)) < 0.01);
  const inForce = matches.filter(m => between(m, stacks));
  const words = [...new Set(inForce.map(m => m.press))].map(press => {
    const slices = [...new Set(inForce.filter(m => m.press === press).flatMap(m => [m.a, m.b]))];
    if (!slices.every(a => a.name && isShown(a))) return 'by hand';
    const [first, ...rest] = slices.sort((a, b) => Number(b.name === 'current') - Number(a.name === 'current')).map(a => `${a.name} ${a.index + 1}`);
    return `${first} with ${rest.join(' and ')}`;
  });
  return [...new Set(words)].join('; ');
}
