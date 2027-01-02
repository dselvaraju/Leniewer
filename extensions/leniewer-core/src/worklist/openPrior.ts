import { nothingCame, outcomeOf, retryStudy, settledStudy } from '../errors/studyLoad';
import { fillEmptySlots } from '../hangingProtocols/hangStudies';

/** Studies asked for here, one request each. */
const onTheWay = new Map<string, Promise<boolean>>();

/** What an empty pane says of a prior that did not come, or not yet, or not whole. Undefined once it is whole. */
export function openingWords(uid: string): string | undefined {
  const outcome = outcomeOf(uid);
  if (outcome === 'waiting') return 'Opening the prior…';
  if (outcome === 'failed') return 'The prior could not be loaded. Try again.';
  return outcome === 'incomplete' ? 'Part of the prior could not be loaded. Try again.' : undefined;
}

/** Opens a study of the archive beside those that are open. False, and said so, where it did not come. */
export function openFromArchive({ servicesManager, extensionManager }: any, uid: string): Promise<boolean> {
  const { displaySetService, uiNotificationService } = servicesManager.services;
  const isOpen = () => displaySetService.getActiveDisplaySets().some((ds: any) => ds.StudyInstanceUID === uid);
  const isWhole = () => !['failed', 'incomplete'].includes(outcomeOf(uid) ?? 'done');
  const say = (message: string) => uiNotificationService?.show({ title: 'Series list', message, type: 'error', duration: 6000 });
  const load = async () => {
    // Asked for already, by the address or a retry: its answer is waited for. In part is asked for again.
    if (outcomeOf(uid) === 'waiting') await settledStudy(uid);
    else if (!isOpen() || !isWhole()) await retryStudy(extensionManager.getActiveDataSource()[0], uid);
    if (!isOpen()) {
      nothingCame(uid);
      say('The study could not be loaded. Try again.');
      return false;
    }
    fillEmptySlots(servicesManager);
    if (!isWhole()) say('Part of this study could not be loaded.');
    return true;
  };
  if (!onTheWay.has(uid)) onTheWay.set(uid, load().finally(() => onTheWay.delete(uid)));
  return onTheWay.get(uid)!;
}
