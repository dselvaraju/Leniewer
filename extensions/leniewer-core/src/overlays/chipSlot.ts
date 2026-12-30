import { useSyncExternalStore } from 'react';

/**
 * Room for a chip in the corner text of a pane, under the relation tag. The
 * engine draws its own corner over that tag, so chips are moved here.
 */
const slots = new Map<string, HTMLElement>();
const refs = new Map<string, (el: HTMLElement | null) => void>();
const listeners = new Set<() => void>();

export function chipSlot(viewportId: string) {
  let ref = refs.get(viewportId);
  if (!ref) {
    ref = el => {
      if (el) slots.set(viewportId, el);
      else slots.delete(viewportId);
      listeners.forEach(l => l());
    };
    refs.set(viewportId, ref);
  }
  return ref;
}

export const useChipSlot = (viewportId: string) =>
  useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => slots.get(viewportId)
  );
