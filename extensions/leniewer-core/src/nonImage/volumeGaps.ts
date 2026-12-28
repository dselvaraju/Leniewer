import { cache, Enums, eventTarget, imageLoader, triggerEvent, utilities } from '@cornerstonejs/core';
import type { OpenProblem } from './data/problem';
import { VolumeCount } from './data/imageProblem';

const FULL = Enums.ImageQualityStatus.FULL_RESOLUTION;
/** With no new image for this long, what has not come is reported as missing. */
const STALL_MS = 30_000;

const EMPTY = Enums.ImageQualityStatus.LOSSY; // above a neighbour's copy, below a real image, so only the real one replaces it
/** Images drawn as empty or asked for again; to be put in place when they come. */
const awaited = new Set<string>();
const progress = new WeakMap<object, { have: number; at: number }>();

const hasSlice = (volume: any, i: number) =>
  volume.cachedFrames?.[i] === FULL || (cache as any).getImageQuality(volume.imageIds[i]) === FULL;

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

export function countVolume(volume: any, failed: Map<string, OpenProblem>): VolumeCount {
  const missing = missingSlices(volume);
  const total = volume.imageIds.length;
  const have = total - missing.length;
  const before = progress.get(volume);
  const now = Date.now();
  if (!before || before.have !== have) progress.set(volume, { have, at: now });
  return {
    name: volume.metadata?.Modality || 'Series',
    total,
    have,
    failed: missing.filter(i => failed.has(volume.imageIds[i])).length,
    stalled: missing.length > 0 && !!before && before.have === have && now - before.at > STALL_MS,
  };
}

/**
 * A slice that never came is zero in the volume, which on a CT is the grey of
 * soft tissue, or a copy of its neighbour. Draw it as empty (below air on CT).
 */
export function blankMissing(volume: any, failed: Map<string, OpenProblem>): boolean {
  if (volume.isDynamicVolume?.()) return false;
  const gaps = missingSlices(volume).filter(
    // A failed retry takes the empty slice out of the cache with it.
    i => failed.has(volume.imageIds[i]) && (cache as any).getImageQuality(volume.imageIds[i]) !== EMPTY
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

/** Puts an image that came after all, by whatever route, in place of its empty slice. */
export function adoptArrived(volume: any): boolean {
  let changed = false;
  volume.imageIds.forEach((imageId: string, i: number) => {
    if (!awaited.has(imageId) || (cache as any).getImageQuality(imageId) !== FULL) return;
    if (volume.cachedFrames) volume.cachedFrames[i] = FULL;
    volume.vtkOpenGLTexture.setUpdatedFrame(i);
    changed = true;
  });
  if (changed) {
    volume.voxelManager?.invalidateCache?.();
    triggerEvent(eventTarget, Enums.Events.IMAGE_VOLUME_MODIFIED, {
      volumeId: volume.volumeId,
      FrameOfReferenceUID: volume.metadata?.FrameOfReferenceUID,
      numberOfFrames: volume.numFrames,
      framesProcessed: volume.framesProcessed,
    });
  }
  return changed;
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
