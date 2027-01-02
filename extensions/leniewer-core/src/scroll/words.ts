import type { PaneSays, Why } from './together';

export const REASON: Record<Why, string> = {
  different: 'different patient',
  unconfirmed: 'patient not confirmed',
  twoPeople: 'more than one patient in this study',
  cine: 'cine is playing',
  noPosition: 'images have no position',
  samePlace: 'several images at one place',
  otherPlane: 'other plane',
  notMatched: 'slices not matched',
};
export const PLANES_ON = 'Planes follow the crosshair';

/** What a pane says of itself, and the same for a small one. */
export function paneWords(s: PaneSays): [string, string] {
  if (s.state === 'position') return ['Scrolling together by position', 'Together: position'];
  if (s.state === 'match') return ['Scrolling together from the slices you matched', 'Together: matched'];
  if (s.state === 'noSlice') return ['Not together: no slice at this place', 'Not together'];
  if (s.state === 'waiting') return ['Waiting for its image', 'Waiting'];
  if (s.state === 'otherWaits') return ['Waiting for the image of the other pane', 'Waiting'];
  if (s.state === 'off') return ['Scrolls alone', 'Alone'];
  return [s.why ? `Scrolls alone: ${REASON[s.why]}` : 'Scrolls alone', 'Alone'];
}

/** What the switch says: how many panes are together, of those that hold a series. */
export function switchWords(on: boolean, says: PaneSays[], panes: number): string {
  if (!on || panes < 2) return 'Scroll together';
  const together = says.filter(s => s.state === 'position' || s.state === 'match').length;
  if (together || says.some(s => s.state === 'noSlice' || s.state === 'waiting' || s.state === 'otherWaits')) return `Scroll together, ${together} of ${panes} panes`;
  const why = says.flatMap(s => (s.state === 'alone' && s.why ? [s.why] : []))[0];
  return `On, no pane can follow${why ? `: ${REASON[why]}` : ''}`;
}
