import { archiveAccess, fetchDicomFile } from './data/archive';
import { readDicomFile, readDocument, readVideoStream, readWaveformGroups } from './data/dicomFile';
import { decodeGroup, EcgGroup } from './data/ecg';
import { openPdf, PdfContent } from './data/pdf';
import { OpenProblem } from './data/problem';
import { checkVideoStream, videoFormat } from './data/video';
import { ItemInfo, videoCannotShow } from './classify';

/** A display set made by sopClassHandler.ts; `leniewerItem` marks everything that is not an image. */
export type NonImageDisplaySet = { displaySetInstanceUID: string; instance: any; leniewerItem: ItemInfo; [k: string]: any };

const listeners = new Set<() => void>();

/** Tells the series list when an item turns out not to be showable. */
export function onCannotShowChanged(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function markCannotShow(ds: NonImageDisplaySet, reason: string) {
  if (ds.leniewerItem.notice === reason) return;
  ds.leniewerItem.notice = reason;
  listeners.forEach(l => l());
}

export type Content =
  | { kind: 'ecg'; groups: (EcgGroup | OpenProblem)[] }
  | { kind: 'pdf'; pdf: PdfContent; bytes: Uint8Array }
  | { kind: 'video'; url: string; duration: number };

export const canPlay = (mime: string) => document.createElement('video').canPlayType(mime) !== '';

/** Reads the clip's length, which also proves that the browser accepts it. */
function probeVideo(url: string, format: string | undefined, signal: AbortSignal): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const done = (settle: () => void) => {
      video.removeAttribute('src');
      video.load();
      settle();
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const { duration, videoWidth } = video;
      done(() =>
        // Sound without a picture means the browser skipped a video track it cannot decode.
        videoWidth && Number.isFinite(duration)
          ? resolve(duration)
          : reject(new OpenProblem('unsupported', 'This browser cannot play the video.'))
      );
    };
    video.onerror = () =>
      done(() =>
        reject(
          format === 'H.264' && canPlay('video/mp4; codecs="avc1.640028"')
            ? new OpenProblem('damaged', 'The video cannot be read.')
            : new OpenProblem('unsupported', 'This browser cannot play the video.')
        )
      );
    signal.addEventListener('abort', () => done(() => reject(new DOMException('Stopped', 'AbortError'))));
    video.src = url;
  });
}

/** Fetches and checks one item. Rejects with an OpenProblem; never returns doubtful content. */
export async function openItem(
  ds: NonImageDisplaySet,
  managers: any,
  { signal, onProgress, onArrived }: { signal: AbortSignal; onProgress: () => void; onArrived: () => void }
): Promise<Content> {
  const { kind, cannotShow } = ds.leniewerItem;
  if (cannotShow || kind === 'other') throw new OpenProblem('unsupported', cannotShow ?? '');
  const bytes = await fetchDicomFile(archiveAccess(managers), ds.instance, { signal, onProgress });
  onArrived();
  const file = readDicomFile(bytes, ds.instance.SOPInstanceUID);

  if (kind === 'ecg') {
    const raw = readWaveformGroups(file);
    if (!raw.length) throw new OpenProblem('damaged', 'The file holds no recording.');
    const groups = raw.map(g => {
      try {
        return decodeGroup(g);
      } catch (e) {
        if (e instanceof OpenProblem) return e;
        throw e;
      }
    });
    if (groups.every(g => g instanceof OpenProblem)) throw groups[0];
    return { kind, groups };
  }
  if (kind === 'pdf') {
    const document = readDocument(file);
    return { kind, bytes: document, pdf: await openPdf(document) };
  }
  const format = videoFormat(file.transferSyntax);
  const reason = videoCannotShow(file.transferSyntax, canPlay);
  if (reason) throw new OpenProblem('unsupported', reason);
  const stream = readVideoStream(file);
  checkVideoStream(stream, format);
  const url = URL.createObjectURL(new Blob([stream as BlobPart], { type: 'video/mp4' }));
  try {
    return { kind, url, duration: await probeVideo(url, format, signal) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

export function disposeContent(content: Content) {
  if (content.kind === 'pdf') content.pdf.dispose();
  if (content.kind === 'video') URL.revokeObjectURL(content.url);
}
