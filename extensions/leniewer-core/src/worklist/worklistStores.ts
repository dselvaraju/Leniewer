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
  // Another tab of this workstation wrote: this one must not overwrite it with what it had.
  window.addEventListener('storage', e => {
    if (e.key !== key || !e.newValue) return;
    try {
      value = { ...fallback, ...JSON.parse(e.newValue) };
      listeners.forEach(l => l());
    } catch {
      // Not ours to read.
    }
  });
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

export function markUnopened(studyUid: string) {
  const { [studyUid]: _, ...rest } = opened.get();
  opened.set(rest);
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

/** Returns what puts it back in its place. */
export function deleteList(id: string): () => void {
  const at = lists.get().items.findIndex(l => l.id === id);
  const list = lists.get().items[at];
  lists.set({ items: lists.get().items.filter(l => l.id !== id) });
  return () => {
    const items = lists.get().items;
    if (list && !items.some(l => l.id === id)) lists.set({ items: [...items.slice(0, at), list, ...items.slice(at)] });
  };
}

export function renameList(id: string, name: string) {
  lists.set({ items: lists.get().items.map(l => (l.id === id ? { ...l, name } : l)) });
}

const view = store<{ kind: 'cards' | 'compact' }>('leniewer.worklistView.v1', { kind: 'cards' });
export const useView = () => useSyncExternalStore(view.subscribe, view.get).kind;
export const setView = (kind: 'cards' | 'compact') => view.set({ kind });
