import { focusPanes } from './focus';

/** Parts of the screen in the order F6 visits them. */
const REGIONS = ['capsule', 'strip', 'panes', 'card', 'dock', 'pill'];
const FIRST_STOP = "button:not([tabindex='-1']):not(:disabled), a[href], textarea, input, [tabindex='0']";

/** Moves the keyboard to the next part of the screen that is there, or with `back` to the one before. */
export function moveRegion(back: boolean) {
  const there = REGIONS.flatMap(name => {
    const el = document.querySelector<HTMLElement>(`[data-region=${name}]`);
    return el && (name === 'panes' || el.matches(FIRST_STOP) || el.querySelector(FIRST_STOP)) ? [{ name, el }] : [];
  });
  if (!there.length) return;
  // Before anything has the keyboard, the reader is with the images.
  const held = there.findIndex(r => r.el.contains(document.activeElement));
  const at = held >= 0 ? held : there.findIndex(r => r.name === 'panes');
  const { name, el } = there[(at + (back ? -1 : 1) + there.length) % there.length];
  if (name === 'panes') focusPanes();
  else (el.matches(FIRST_STOP) ? el : el.querySelector<HTMLElement>(FIRST_STOP))!.focus();
}

/** F6 and Shift+F6, except while a window or a menu holds the keyboard. */
export function installRegionKeys(): () => void {
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'F6' || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    if (document.querySelector('[role=dialog], [role=menu]')) return;
    moveRegion(e.shiftKey);
  };
  window.addEventListener('keydown', onKey, true);
  return () => window.removeEventListener('keydown', onKey, true);
}
