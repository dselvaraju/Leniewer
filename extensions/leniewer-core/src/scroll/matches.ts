import { plus, samePlane, Stack, Vec } from './places';

/**
 * Frames of reference that the reader matched: how far each lies from the
 * others of its group, for the slices of one plane. In memory only.
 *
 * The whole way from one slice's middle to the other's is kept. With only the
 * part across the slices, two stacks at a small angle to each other would
 * leave the very slices that were matched.
 */
type Group = { normal: Vec; from: Map<string, Vec>; /** The last match made in it, in words. */ words?: string };
export type Matches = Group[];

const ZERO: Vec = [0, 0, 0];
const holds = (g: Group, s: Stack) => g.from.has(s.frame) && samePlane(g.normal, s.normal);

/** What to add to a place in `a` to have it in `b`. Undefined where nothing says so. */
export function between(matches: Matches, a: Stack, b: Stack): { shift: Vec; by: 'position' | 'match' } | undefined {
  if (a.frame === b.frame) return { shift: ZERO, by: 'position' };
  const g = matches.find(m => holds(m, a) && holds(m, b));
  return g && { shift: plus(g.from.get(b.frame)!, g.from.get(a.frame)!, -1), by: 'match' };
}

/** Without some frames. Its words may name one of them, so they go too. */
function without(g: Group, isGone: (frame: string) => boolean): Group {
  const from = new Map([...g.from].filter(([f]) => !isGone(f)));
  return from.size === g.from.size ? g : { normal: g.normal, from };
}

export type Shown = { stack: Stack; index: number };

/** The slices shown are at the same place as that of `lead`. Each frame goes over to its group; the first slice of a frame counts. */
export function match(matches: Matches, lead: Shown, others: Shown[], words?: string): Matches {
  const { normal, frame } = lead.stack;
  const old = matches.find(m => holds(m, lead.stack));
  const from = new Map(old?.from ?? [[frame, ZERO]]);
  const own = from.get(frame)!;
  const here = lead.stack.middles[lead.index];
  const done = new Set([frame]);
  for (const { stack, index } of others) {
    if (done.has(stack.frame) || !samePlane(stack.normal, normal)) continue;
    done.add(stack.frame);
    from.set(stack.frame, plus(own, plus(stack.middles[index], here, -1)));
  }
  // A frame has one place for each plane: it leaves the group it was in.
  const rest = matches
    .filter(m => m !== old)
    .map(m => (samePlane(m.normal, normal) ? without(m, f => done.has(f)) : m))
    .filter(m => m.from.size > 1);
  return from.size > 1 ? [...rest, { normal: old?.normal ?? normal, from, words }] : rest;
}

/** Takes the frames of these series out of every match of their plane. */
export const forget = (matches: Matches, stacks: Stack[]): Matches =>
  matches
    .map(m => without(m, f => stacks.some(s => s.frame === f && samePlane(s.normal, m.normal))))
    .filter(m => m.from.size > 1);

/** The matches in force between these series. */
export const inForceFor = (matches: Matches, stacks: Stack[]): Matches =>
  matches.filter(m => new Set(stacks.filter(s => holds(m, s)).map(s => s.frame)).size > 1);
