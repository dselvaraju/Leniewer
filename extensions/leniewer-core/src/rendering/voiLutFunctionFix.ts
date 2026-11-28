import { Enums, eventTarget, imageLoader, metaData } from '@cornerstonejs/core';
import dicomImageLoader from '@cornerstonejs/dicom-image-loader';

/**
 * Honour VOI LUT Function (0028,1056) on every loaded image.
 *
 * The image loader reads the attribute as `voiLUTFunction[0]`, expecting an
 * array, but the metadata providers return it as a plain string. An image
 * with VOILUTFunction = SIGMOID (most vendor mammograms) therefore got the
 * function "S": the engine rejects it, the window is never set and the image
 * renders black, thumbnails included.
 *
 * The metadata itself is left alone because volume rendering reads it as a
 * string and handles SIGMOID correctly. Instead each image object is
 * corrected as it comes out of the loader, before any viewport sees it:
 *  - DICOMweb (`wadors:`) images stream through a progressive iterator, so
 *    the loader is wrapped and the iterator's results are corrected.
 *  - Other loaders (local files) resolve a plain promise; IMAGE_LOADED fires
 *    from the loader's own promise handler, ahead of the viewport's.
 */
const VALID = ['LINEAR', 'LINEAR_EXACT', 'SIGMOID'];

export function normalizeVoiLutFunction(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const fn = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return VALID.includes(fn) ? fn : undefined;
}

function fixImage<T>(image: T): T {
  const img = image as any;
  if (img && img.voiLUTFunction !== undefined && !VALID.includes(img.voiLUTFunction)) {
    img.voiLUTFunction = normalizeVoiLutFunction(metaData.get('voiLutModule', img.imageId)?.voiLUTFunction);
  }
  return image;
}

let listening = false;

/** Called once at registration: covers loaders that resolve a plain promise. */
export function installVoiLutFunctionFix() {
  if (listening) return;
  listening = true;
  eventTarget.addEventListener(Enums.Events.IMAGE_LOADED, (evt: any) => fixImage(evt.detail?.image));
}

/**
 * Called on mode enter, after the engine registered its DICOMweb loader.
 * Re-registering wraps the original export, never a previous wrapper, so it
 * is safe to call on every mode enter.
 */
export function wrapDicomwebLoaderForVoiLutFunction() {
  const original = dicomImageLoader.wadors?.loadImage;
  if (!original) return;
  imageLoader.registerImageLoader('wadors', (imageId: string, options: any) => {
    const loadObject: any = original(imageId, options);
    const iterator = loadObject?.promise?.iterator;
    if (iterator?.add) {
      const add = iterator.add.bind(iterator);
      iterator.add = (image: unknown, done?: boolean) => add(fixImage(image), done);
    }
    return loadObject;
  });
}
