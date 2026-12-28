/** The frame an image id stands for, from 1. */
export const frameOf = (imageId: string) => Number(/\/frames\/(\d+)/.exec(imageId)?.[1] ?? /[?&]frame=(\d+)/.exec(imageId)?.[1] ?? 0) || undefined;

const withFrame = (imageId: string, frame: number) => imageId.replace(/(\/frames\/|[?&]frame=)\d+/, `$1${frame}`);

export const manyFrames = (instance: any) => Number(instance?.NumberOfFrames) > 1;

/**
 * Where a stored image, or one frame of it, stands in what is loaded. A file
 * of many frames is one image in its series, which each frame's id does not match.
 */
export function placeOf(displaySets: any[], seriesInstanceUid: string, sopInstanceUid: string, frame?: number) {
  for (const ds of displaySets) {
    if (ds.SeriesInstanceUID !== seriesInstanceUid) continue;
    const at = ds.images?.findIndex((i: any) => i.SOPInstanceUID === sopInstanceUid && (manyFrames(i) || !frame || (frameOf(i.imageId) ?? 1) === frame)) ?? -1;
    if (at < 0) continue;
    const instance = ds.images[at];
    if (!manyFrames(instance)) return { ds, instance, index: at, imageId: instance.imageId as string };
    const own = Math.min(Math.max(frame ?? 1, 1), Number(instance.NumberOfFrames));
    const before = ds.images.slice(0, at).reduce((n: number, i: any) => n + (Number(i.NumberOfFrames) || 1), 0);
    return { ds, instance, index: before + own - 1, imageId: withFrame(instance.imageId, own), frame: own };
  }
  return undefined;
}

/** "Im 12", or "Im 1 frame 46": the number of the file alone names no picture in it. */
export const imageName = (k: { instanceNumber?: number; imageIndex: number; frame?: number }) =>
  `Im ${k.instanceNumber ?? (k.frame ? 1 : k.imageIndex + 1)}${k.frame ? ` frame ${k.frame}` : ''}`;
