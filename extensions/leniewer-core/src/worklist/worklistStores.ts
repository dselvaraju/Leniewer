import { useSyncExternalStore } from 'react';
import type { DateRange } from './useStudySearch';

/**
 * Per-workstation worklist state, kept in localStorage: which studies were
 * opened here (shown as read), and the reader's saved lists. Both survive a
 * reload; neither leaves this browser.
 */
function store<T>(key: string, fallback: T) {
  let value: T = fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) value = { ...fallback, ...JSON.parse(raw) };
  } catch {
    value = fallback;
  }
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Private windows: kept for this session only.
      }
      listeners.forEach(l => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

/** StudyInstanceUID -> when it was last opened on this workstation (ISO time). */
const opened = store<Record<string, string>>('leniewer.opened.v1', {});
const MAX_OPENED = 2000;

export function markOpened(studyUids: string[]) {
  const now = new Date().toISOString();
  const next = { ...opened.get() };
  studyUids.forEach(u => (next[u] = now));
  const entries = Object.entries(next).sort(([, a], [, b]) => b.localeCompare(a)).slice(0, MAX_OPENED);
  opened.set(Object.fromEntries(entries));
}

export function useOpened(): Record<string, string> {
  return useSyncExternalStore(opened.subscribe, opened.get);
}

export type SavedList = {
  id: string;
  name: string;
  text: string;
  modalities: string[];
  range: DateRange;
  unreadOnly: boolean;
};

const lists = store<{ items: SavedList[] }>('leniewer.lists.v1', { items: [] });

export function useSavedLists(): SavedList[] {
  return useSyncExternalStore(lists.subscribe, () => lists.get().items);
}

export function saveList(list: Omit<SavedList, 'id'>) {
  const id = `l${Date.now().toString(36)}`;
  lists.set({ items: [...lists.get().items, { ...list, id }] });
  return id;
}

export function deleteList(id: string) {
  lists.set({ items: lists.get().items.filter(l => l.id !== id) });
}
