import { cache, metaData, utilities as csUtils } from '@cornerstonejs/core';
import { cineStore } from '../overlays/cine';
import { centreOf, plus, NoStack, Plane, Stack, stackOf, Vec } from './places';
import type { Pane } from './together';

const numbers = (v: unknown, n: number): number[] | undefined => {
  const list = Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v as any, Number) : [];
  return list.length === n && list.every(Number.isFinite) ? list : undefined;
};

/** From the file itself: the engine fills in a place where there is none. */
function planeOf(imageId: string): Plane | undefined {
  const i: any = metaData.get('instance', imageId) ?? {};
  const origin = numbers(i.ImagePositionPatient, 3);
  const turned = numbers(i.ImageOrientationPatient, 6);
  const spacing = numbers(i.PixelSpacing, 2);
  if (!origin || !turned || !spacing) return undefined;
  return {
    frame: i.FrameOfReferenceUID || undefined,
    origin: origin as Vec,
    row: turned.slice(0, 3) as Vec,
    column: turned.slice(3) as Vec,
    size: [spacing[1] * (Number(i.Columns) - 1), spacing[0] * (Number(i.Rows) - 1)],
  };
}

/** The engine keeps one list of images for as long as the series is shown. */
const stacks = new WeakMap<string[], Stack | NoStack>();

function stackOfImages(ids: string[], own: string) {
  if (!stacks.has(ids)) stacks.set(ids, stackOf(ids.map(planeOf), own));
  return stacks.get(ids)!;
}

/** The slices of a volume view, which the engine lays out evenly from where it stands. */
function stackOfVolume(viewport: any, own: string): { stack: Stack; drawn: number } | undefined {
  if (!viewport.getAllVolumeIds().length) return undefined;
  const slices = csUtils.getImageSliceDataForVolumeViewport(viewport);
  if (!slices || slices.numberOfSlices < 2) return undefined;
  const { focalPoint, viewPlaneNormal } = viewport.getCamera();
  const { spacingInNormalDirection: step } = csUtils.getTargetVolumeAndSpacingInNormalDir(viewport, viewport.getCamera());
  const normal = [...viewPlaneNormal] as Vec;
  const middles = Array.from({ length: slices.numberOfSlices }, (_, i) => plus([...focalPoint] as Vec, normal, (i - slices.imageIndex) * step));
  return { stack: { frame: viewport.getFrameOfReferenceUID() || own, normal, middles, centre: centreOf(middles), step }, drawn: slices.imageIndex };
}

export type Read = Pick<Pane, 'studyUid' | 'stack' | 'drawn'> & { cine: boolean; /** Another one for every series given to the pane. */ series: unknown };

/** What an image pane shows now. Undefined for a single image, a 3D view, or before its images are known. */
export function readPane(viewport: any): Read | undefined {
  if (!viewport || viewport.type === 'volume3d') return undefined;
  const isVolume = !!viewport.getAllVolumeIds;
  const volumeId = isVolume ? viewport.getAllVolumeIds()[0] : undefined;
  const ids: string[] = (isVolume ? (cache.getVolume(volumeId) as any)?.imageIds : viewport.getImageIds?.()) ?? [];
  if (ids.length < 2) return undefined;
  // Whose the images are is asked of the images: the layout knows of a new series before the pane has it.
  const { StudyInstanceUID: studyUid, SeriesInstanceUID }: any = metaData.get('instance', ids[0]) ?? {};
  if (!studyUid) return undefined;
  const own = `series ${SeriesInstanceUID}`;
  const all = { studyUid, cine: !!cineStore.get(viewport.id)?.isPlaying };
  if (isVolume) {
    const read = stackOfVolume(viewport, own);
    return read && { ...all, ...read, series: volumeId };
  }
  const drawn = ids.indexOf(viewport.getCornerstoneImage?.()?.imageId);
  return { ...all, stack: stackOfImages(ids, own), ...(drawn >= 0 ? { drawn } : {}), series: ids };
}
