import { cache, Enums, eventTarget, imageLoader, triggerEvent, utilities } from '@cornerstonejs/core';
import type { OpenProblem } from './data/problem';
import { VolumeCount } from './data/imageProblem';
import { reportMissingParts } from '../errors/engineParts';

const FULL = Enums.ImageQualityStatus.FULL_RESOLUTION;
/** With no new image for this long, what has not come is reported as missing. */
const STALL_MS = 30_000;

const EMPTY = Enums.ImageQualityStatus.LOSSY; // above a neighbour's copy, below a real image, so only the real one replaces it
/** Images drawn as empty or asked for again; to be put in place when they come. */
const awaited = new Set<string>();
/** Images that came late and are in the volume, but not yet in the picture of this viewport. */
const undrawn = new WeakMap<object, Set<string>>();
const progress = new WeakMap<object, { have: number; at: number }>();

const hasSlice = (volume: any, i: number) =>
  volume.cachedFrames?.[i] === FULL || (cache as any).getImageQuality(volume.imageIds[i]) === FULL;

/** Tells the graphics card that a slice changed. Without it a slice drawn as empty would never be seen. */
const canRedrawSlices = (volume: any) =>
  reportMissingParts({ 'volume.vtkOpenGLTexture.setUpdatedFrame': volume.vtkOpenGLTexture?.setUpdatedFrame });

/** The image series a viewport draws as volumes; overlays made in the browser are not among them. */
export function volumesOf(viewport: any): any[] {
  const ids: string[] = viewport?.getAllVolumeIds?.() ?? [];
  return ids.map(id => cache.getVolume(id) as any).filter(v => v?.loadStatus && v.imageIds?.length);
}

export function missingSlices(volume: any): number[] {
  const missing: number[] = [];
  for (let i = 0; i < volume.imageIds.length; i++) if (!hasSlice(volume, i)) missing.push(i);
  return missing;
}

function notInPicture(volume: any, viewport: object): number[] {
  const waiting = undrawn.get(viewport);
  const missing: number[] = [];
  volume.imageIds.forEach((id: string, i: number) => {
    if (!hasSlice(volume, i) || awaited.has(id) || waiting?.has(id)) missing.push(i);
  });
  return missing;
}

/** Call before asking for the drawing that puts these images in the picture. */
export function expectDrawn(viewport: any, imageIds: string[]) {
  if (!imageIds.length) return;
  // One set for the viewport: more images may come before the first ones are drawn.
  const waiting = undrawn.get(viewport) ?? new Set<string>();
  imageIds.forEach(id => waiting.add(id));
  undrawn.set(viewport, waiting);
  viewport.element?.addEventListener(Enums.Events.IMAGE_RENDERED, () => imageIds.forEach(id => waiting.delete(id)), { once: true });
}

/** Drawn as empty for now. Such an image is no longer on its way as far as the picture goes. */
const isBlank = (volume: any, i: number) => (cache as any).getImageQuality(volume.imageIds[i]) === EMPTY;

/** With a viewport: what its picture holds. A late image counts only once it has been drawn there. */
export function countVolume(volume: any, failed: Map<string, OpenProblem>, viewport?: object): VolumeCount {
  const arrived = missingSlices(volume);
  const total = volume.imageIds.length;
  const come = total - arrived.length;
  const before = progress.get(volume);
  const now = Date.now();
  if (!before || before.have !== come) progress.set(volume, { have: come, at: now });
  const stalled = arrived.length > 0 && !!before && before.have === come && now - before.at > STALL_MS;
  const missing = viewport ? notInPicture(volume, viewport) : arrived;
  const have = total - missing.length;
  const gone = missing.filter(i => failed.has(volume.imageIds[i]) || isBlank(volume, i));
  return {
    name: volume.metadata?.Modality || 'Series',
    total,
    have,
    failed: gone.length,
    stalled,
    blanked: missing.every(i => isBlank(volume, i)),
  };
}

/**
 * A slice that never came is zero in the volume, which on a CT is the grey of
 * soft tissue, or a copy of its neighbour. Draw it as empty (below air on CT):
 * one that failed at once, one that is only late when nothing comes any more.
 */
export function blankMissing(volume: any, failed: Map<string, OpenProblem>): boolean {
  // The frames of a 4D series are kept in another way; `blanked` stays false for it.
  if (volume.isDynamicVolume?.() || !canRedrawSlices(volume)) return false;
  const { stalled } = countVolume(volume, failed);
  const gaps = missingSlices(volume).filter(
    // A failed retry takes the empty slice out of the cache with it.
    i => (stalled || failed.has(volume.imageIds[i])) && !isBlank(volume, i)
  );
  if (!gaps.length) return false;
  const [width, height] = volume.dimensions;
  const numberOfComponents = volume.voxelManager?.numberOfComponents || 1;
  const Data = (globalThis as any)[volume.dataType] ?? Float32Array;
  const signed = /^(Int|Float)(16|32)/.test(volume.dataType);
  const scalarData = new Data(width * height * numberOfComponents).fill(volume.metadata?.Modality === 'CT' && signed ? -2000 : 0);
  gaps.forEach(i => {
    const imageId = volume.imageIds[i];
    (cache as any).setPartialImage(imageId, {
      imageId,
      width,
      height,
      rows: height,
      columns: width,
      numberOfComponents,
      sizeInBytes: 0,
      // Left out of the series' own range.
      minPixelValue: Infinity,
      maxPixelValue: -Infinity,
      imageQualityStatus: EMPTY,
      voxelManager: utilities.VoxelManager.createImageVoxelManager({ width, height, numberOfComponents, scalarData }),
      getPixelData: () => scalarData,
    });
    awaited.add(imageId);
    volume.vtkOpenGLTexture.setUpdatedFrame(i);
  });
  volume.voxelManager?.invalidateCache?.();
  return true;
}

/** Puts an image that came after all, by whatever route, in place of its empty slice. Returns those images. */
export function adoptArrived(volume: any): string[] {
  const adopted: string[] = [];
  volume.imageIds.forEach((imageId: string, i: number) => {
    if (!awaited.has(imageId) || (cache as any).getImageQuality(imageId) !== FULL) return;
    if (volume.cachedFrames) volume.cachedFrames[i] = FULL;
    volume.vtkOpenGLTexture?.setUpdatedFrame?.(i);
    adopted.push(imageId);
  });
  if (adopted.length) {
    volume.voxelManager?.invalidateCache?.();
    triggerEvent(eventTarget, Enums.Events.IMAGE_VOLUME_MODIFIED, {
      volumeId: volume.volumeId,
      FrameOfReferenceUID: volume.metadata?.FrameOfReferenceUID,
      numberOfFrames: volume.numFrames,
      framesProcessed: volume.framesProcessed,
    });
  }
  return adopted;
}

/** Called once every volume has taken the image. */
export function forgetArrived() {
  awaited.forEach(id => (cache as any).getImageQuality(id) === FULL && awaited.delete(id));
}

export function retryVolume(volume: any) {
  progress.delete(volume);
  missingSlices(volume).forEach(i => {
    const imageId = volume.imageIds[i];
    // A request that hangs would be handed back as it is.
    if ((cache as any).getImageLoadObject(imageId)) {
      try {
        cache.removeImageLoadObject(imageId, { force: true });
      } catch {
        // Already gone.
      }
    }
    awaited.add(imageId);
    imageLoader.loadAndCacheImage(imageId, volume.getLoaderImageOptions(imageId)).catch(() => {}); // reported by the load-failed event
  });
}
