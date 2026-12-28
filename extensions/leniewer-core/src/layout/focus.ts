import { keyOf } from '../toolbar/labels';

/** Gives the keyboard back to the images, where the reader's keys work. */
export function focusPanes() {
  document.querySelector<HTMLElement>('.lw-panes')?.focus({ preventScroll: true });
}

/** Keys that arrange the screen; they work from every part of it. */
const SCREEN_KEYS = ['leniewer.strip', 'leniewer.card', 'leniewer.focus', 'leniewer.cornerText'];

/** On a part beside the images, for keydown and keypress: what is typed there does not reach the image. */
export const keepFromImage = (hotkeysManager: any) => (e: { key: string; ctrlKey: boolean; metaKey: boolean; stopPropagation: () => void }) => {
  if (e.key === 'Tab' || /^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey) return;
  if (SCREEN_KEYS.some(id => keyOf(hotkeysManager, id).toLowerCase() === e.key.toLowerCase())) return;
  e.stopPropagation();
};
