import { toPart10 } from '../keyImages/kos';

const WAIT_MS = 30_000;

/** The archive may or may not have what was sent. */
export class NoAnswer extends Error {}

/** Stores an object in the archive. Fails with the reason in words, or with NoAnswer. */
export async function sendToArchive(dataSource: any, dataset: any): Promise<void> {
  let timer = 0;
  try {
    await Promise.race([
      dataSource.store.dicom(toPart10(dataset)),
      new Promise((_, reject) => (timer = window.setTimeout(() => reject(new NoAnswer('the archive did not answer')), WAIT_MS))),
    ]);
  } catch (e: any) {
    if (e?.status === 0) throw new NoAnswer('the archive did not answer');
    throw e?.status ? new Error(e.status >= 500 ? `the archive has a fault (${e.status})` : `the archive refused it (${e.status})`) : e;
  } finally {
    window.clearTimeout(timer);
  }
}
