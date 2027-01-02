import type { StudyRelation } from '../worklist/patientMatch';
import { backAtTie, linkedBy, Matches, placeIn } from './matches';
import { NoStack, samePlane, sliceAt, Stack } from './places';

/** What a pane holds, as far as scrolling together goes by it. */
export type Pane = {
  id: string;
  studyUid: string;
  relation: StudyRelation;
  /** The study names more than one patient. */
  twoPeople: boolean;
  stack: Stack | NoStack;
  /** The image drawn, not the one asked for. */
  drawn?: number;
  /** The image it is going to, or already at. */
  at?: number;
  cine?: boolean;
  /** Switched off by the reader for this pane. */
  alone?: boolean;
};
export type Why = 'different' | 'unconfirmed' | 'twoPeople' | 'cine' | NoStack | 'notMatched';
export type PaneSays =
  | { state: 'position' | 'match' | 'noSlice' | 'waiting' | 'otherWaits' | 'off' }
  | { state: 'alone'; why?: Why };

const CONFIRMED = new Set<StudyRelation>(['current', 'prior', 'newer', 'same-day', 'undated']);

/** Why two panes can't scroll together, the first reason that fits. The patient comes before anything else. */
export function whyNot(a: Pane, b: Pane, matches: Matches): Why | undefined {
  if (a.twoPeople || b.twoPeople) return 'twoPeople';
  if (a.studyUid !== b.studyUid) {
    if (a.relation === 'different' || b.relation === 'different') return 'different';
    if (!CONFIRMED.has(a.relation) || !CONFIRMED.has(b.relation)) return 'unconfirmed';
  }
  if (a.cine || b.cine) return 'cine';
  for (const { stack } of [b, a]) if (typeof stack === 'string') return stack;
  const [s, t] = [a.stack as Stack, b.stack as Stack];
  if (!samePlane(s.normal, t.normal)) return 'otherPlane';
  return linkedBy(matches, s, t) ? undefined : 'notMatched';
}

/** Which image of `pane` belongs to the one `lead` shows, and by what. */
export function partner(lead: Pane, index: number, pane: Pane, matches: Matches): { index?: number; by: 'position' | 'match' } | undefined {
  if (lead.alone || pane.alone || whyNot(lead, pane, matches)) return undefined;
  const [from, to] = [lead.stack as Stack, pane.stack as Stack];
  const place = placeIn(matches, from, index, to);
  return place && { index: sliceAt(to, place, backAtTie(from, to)), by: linkedBy(matches, from, to)! };
}

/** What each pane may say of itself now. It rests on the images drawn, never on the switch. */
export function says(panes: Pane[], leadId: string, matches: Matches): Map<string, PaneSays> {
  const out = new Map<string, PaneSays>();
  const lead = panes.find(p => p.id === leadId);
  if (!lead) return out;
  const states = panes.filter(p => p !== lead).map((p): PaneSays => {
    let said: PaneSays;
    if (p.alone) said = { state: 'off' };
    else if (lead.alone) said = { state: 'alone' };
    else {
      const why = whyNot(lead, p, matches);
      const to = lead.drawn === undefined ? undefined : partner(lead, lead.drawn, p, matches);
      if (why) said = { state: 'alone', why };
      // It has drawn what it was sent to, and the pane that leads has not.
      else if (p.at !== undefined && p.at === p.drawn && lead.at !== undefined && lead.at !== lead.drawn && to?.index !== p.drawn) said = { state: 'otherWaits' };
      else if (!to) said = { state: 'waiting' };
      else if (to.index === undefined) said = { state: 'noSlice' };
      else said = { state: to.index === p.drawn ? to.by : 'waiting' };
    }
    out.set(p.id, said);
    return said;
  });
  if (lead.alone) out.set(lead.id, { state: 'off' });
  else {
    const by = states.find(s => s.state === 'match') ?? states.find(s => s.state === 'position');
    const own = typeof lead.stack === 'string' ? lead.stack : undefined;
    if (by) out.set(lead.id, by);
    else if (states.every(s => s.state === 'alone' || s.state === 'off')) {
      const unmatched = states.some(s => s.state === 'alone' && s.why === 'notMatched') && states.every(s => s.state === 'off' || (s.state === 'alone' && s.why === 'notMatched'));
      const why = lead.cine ? 'cine' : (own ?? (unmatched ? 'notMatched' : undefined));
      out.set(lead.id, { state: 'alone', ...(why ? { why } : {}) });
    }
  }
  return out;
}
