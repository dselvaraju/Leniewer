import { useSyncExternalStore } from 'react';
import { fillEmptySlots } from '../hangingProtocols/hangStudies';

/** Studies on their way from the archive, one request each. */
const onTheWay = new Map<string, Promise<boolean>>();
/** Studies that did not come when last asked for. */
const failed = new Set<string>();
let version = 0;
const listeners = new Set<() => void>();
const changed = () => {
  version += 1;
  listeners.forEach(l => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** What an empty pane says of a prior that was asked for. */
export const openingWords = (uid: string): string | undefined =>
  onTheWay.has(uid) ? 'Opening the prior…' : failed.has(uid) ? 'The prior could not be loaded. Try again.' : undefined;
export const useOpening = () => useSyncExternalStore(subscribe, () => version);

/** Opens a study of the archive beside those that are open. False, and said so, where it did not come. */
export function openFromArchive({ servicesManager, extensionManager }: any, uid: string): Promise<boolean> {
  const { displaySetService, uiNotificationService } = servicesManager.services;
  const isOpen = () => displaySetService.getActiveDisplaySets().some((ds: any) => ds.StudyInstanceUID === uid);
  if (isOpen()) return Promise.resolve(true);
  if (!onTheWay.has(uid)) {
    const load = async () => {
      try {
        await extensionManager.getActiveDataSource()?.[0]?.retrieve?.series?.metadata?.({ StudyInstanceUID: uid });
        fillEmptySlots(servicesManager);
        return true;
      } catch {
        failed.add(uid);
        uiNotificationService?.show({ title: 'Series list', message: 'The study could not be loaded. Try again.', type: 'error', duration: 6000 });
        return false;
      } finally {
        onTheWay.delete(uid);
        changed();
      }
    };
    failed.delete(uid);
    onTheWay.set(uid, load());
    changed();
  }
  return onTheWay.get(uid)!;
}
