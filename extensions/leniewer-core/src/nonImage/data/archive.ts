import dicomImageLoader from '@cornerstonejs/dicom-image-loader';
import { unpackMultipart } from './multipart';
import { OpenProblem } from './problem';

/**
 * The original DICOM file of one instance. It is always asked for at the
 * configured archive address with the user's sign-in; the addresses inside the
 * metadata (BulkDataURI) are never used, because archives often write their
 * internal host there. One whole file also keeps samples and scaling together.
 */
export type ArchiveAccess = { wadoRoot?: string; headers: Record<string, string> };

export function archiveAccess({ servicesManager, extensionManager }): ArchiveAccess {
  const [source] = extensionManager.getActiveDataSource?.() ?? [];
  return {
    wadoRoot: source?.getConfig?.()?.wadoRoot,
    headers: servicesManager.services.userAuthenticationService?.getAuthorizationHeader?.() ?? {},
  };
}

function refusal(status: number) {
  if (status === 401 || status === 403) return 'The archive did not accept your sign-in for this file.';
  if (status === 404 || status === 410) return 'The archive does not have this file any more.';
  return 'The archive did not send the file.';
}

async function request(access: ArchiveAccess, instance: any, signal: AbortSignal): Promise<Response> {
  if (!access.wadoRoot) throw new OpenProblem('failed', 'This archive does not hand out the original file.');
  const { StudyInstanceUID, SeriesInstanceUID, SOPInstanceUID } = instance;
  const url = `${access.wadoRoot}/studies/${StudyInstanceUID}/series/${SeriesInstanceUID}/instances/${SOPInstanceUID}`;
  let response: Response;
  try {
    response = await fetch(url, {
      // As stored: video cannot be converted, and converting anything else gains nothing.
      headers: { ...access.headers, Accept: 'multipart/related; type="application/dicom"; transfer-syntax=*' },
      signal,
      // The user's sign-in goes to the configured archive and nowhere else.
      redirect: 'manual',
    });
  } catch {
    throw new OpenProblem('failed', 'The archive could not be reached.');
  }
  if (response.type === 'opaqueredirect') {
    throw new OpenProblem('failed', 'The archive passed the request on to another address, which Leniewer does not follow.');
  }
  if (!response.ok || !response.body) throw new OpenProblem('failed', refusal(response.status));
  return response;
}

const isLocal = (instance: any) => String(instance?.url ?? '').startsWith('dicomfile:');

export async function fetchDicomFile(
  access: ArchiveAccess,
  instance: any,
  { signal, onProgress }: { signal: AbortSignal; onProgress: () => void }
): Promise<Uint8Array> {
  // Opened from the user's own computer: already in the browser.
  if (isLocal(instance)) return new Uint8Array(await dicomImageLoader.wadouri.loadFileRequest(instance.url));

  const response = await request(access, instance, signal);
  const reader = response.body!.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
      onProgress();
    }
  } catch {
    throw new OpenProblem('failed', 'The connection to the archive was lost.');
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    bytes.set(c, at);
    at += c.length;
  }
  return unpackMultipart(bytes, response.headers.get('content-type'));
}

/**
 * How a file is encoded, read from its first bytes, for archives that leave it
 * out of the metadata. The transfer is stopped as soon as it is known.
 */
export async function peekTransferSyntax(access: ArchiveAccess, instance: any): Promise<string | undefined> {
  if (isLocal(instance)) return undefined;
  const abort = new AbortController();
  try {
    const reader = (await request(access, instance, abort.signal)).body!.getReader();
    let head = '';
    while (head.length < 8192) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const c of value.subarray(0, 8192)) head += String.fromCharCode(c);
      // (0002,0010) UI, two length bytes, then the UID.
      const m = /\x02\x00\x10\x00UI[\s\S]{2}([\d.]+)[^\d.]/.exec(head);
      if (m) return m[1];
    }
  } catch {
    // Not known before opening; opening it will say what is wrong.
  } finally {
    abort.abort();
  }
  return undefined;
}
