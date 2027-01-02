import { fillEmptySlots } from '../hangingProtocols/hangStudies';

/** Studies on their way from the archive, one request each. */
const onTheWay = new Map<string, Promise<boolean>>();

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
        uiNotificationService?.show({ title: 'Series list', message: 'The study could not be loaded. Try again.', type: 'error', duration: 6000 });
        return false;
      } finally {
        onTheWay.delete(uid);
      }
    };
    onTheWay.set(uid, load());
  }
  return onTheWay.get(uid)!;
}
