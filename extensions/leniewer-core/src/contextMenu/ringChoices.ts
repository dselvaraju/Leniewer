import { SHORT_LABELS } from '../toolbar/labels';
import { DOCK_GROUPS, leniewerToolbarButtons } from '../toolbar/toolbarButtons';

export const COMPARE = 'compare';
export const PLACE_NAMES = ['Top', 'Upper right', 'Lower right', 'Bottom', 'Lower left', 'Upper left'];
export const USUAL = ['Length', 'WindowLevel', 'Zoom', 'leniewer.keyImage', COMPARE, 'leniewer.undo'];

const NAMES: Record<string, string> = { [COMPARE]: 'Current beside prior', 'leniewer.cornerText': 'Corner text' };
const nameOf = (id: string) => NAMES[id] ?? SHORT_LABELS[id] ?? leniewerToolbarButtons.find(b => b.id === id)?.props.label ?? id;

/** All that a place can hold: every tool of the dock, and the current study beside its prior. */
export const CHOICES = [...DOCK_GROUPS.flatMap(g => g.tools), COMPARE]
  .map(id => ({ value: id, label: nameOf(id) }))
  .sort((a, b) => a.label.localeCompare(b.label));

/** The six as saved. A name that is not known, or there twice, gives way to the usual one. */
export function ringChoices(saved?: unknown): string[] {
  const known = (Array.isArray(saved) ? saved : []).slice(0, USUAL.length).map((id, i, all) => (CHOICES.some(c => c.value === id) && all.indexOf(id) === i ? id : undefined));
  const free = USUAL.filter(id => !known.includes(id));
  const take = (id: string) => free.splice(Math.max(0, free.indexOf(id)), 1)[0];
  return USUAL.map((usual, i) => known[i] ?? take(usual));
}

/** Puts a tool on a place; one that has a place already swaps with it. */
export const choose = (six: string[], place: number, id: string) => six.map((now, i) => (i === place ? id : now === id ? six[place] : now));

type Pane = { empty: boolean; nonImage: boolean; plane: boolean; canUndo: boolean; canRedo: boolean };

/** Why a place cannot be used in the pane, or undefined. `off` is the tool's own reason. */
export function whyDimmed(id: string, pane: Pane, off?: string): string | undefined {
  if (id === COMPARE) return off;
  if (pane.nonImage) return off;
  if (pane.empty) return 'Open an image first';
  if (id === 'leniewer.keyImage' && pane.plane) return 'Works on original images, not on planes';
  if (id === 'leniewer.undo' && !pane.canUndo) return 'Nothing to undo';
  if (id === 'leniewer.redo' && !pane.canRedo) return 'Nothing to redo';
  return off;
}
