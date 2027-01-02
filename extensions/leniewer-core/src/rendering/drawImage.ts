import { metaData, utilities } from '@cornerstonejs/core';

const WAIT_MS = 10_000;

/** Whether an image id stands for this file now: those of files on this device start again at each visit. */
export const isImageOf = (imageId: string, sopInstanceUid: string) => metaData.get('instance', imageId)?.SOPInstanceUID === sopInstanceUid;

/**
 * One image, whole, 256 x 256 on black, in its own window as filed. Fails when
 * there is no answer in 10 s. The engine draws an image once at a time in each
 * rendering engine, so two that may draw the same image need one each.
 */
export async function drawImage(imageId: string, options: { renderingEngineId?: string; priority?: number } = {}): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  let timer = 0;
  try {
    await Promise.race([
      utilities.loadImageToCanvas({ canvas, imageId, thumbnail: true, ...options }),
      new Promise((_, reject) => (timer = window.setTimeout(() => reject(new Error('no answer')), WAIT_MS))),
    ]);
  } finally {
    window.clearTimeout(timer);
  }
  return canvas;
}
