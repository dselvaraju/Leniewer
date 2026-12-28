import { cache, utilities as csUtils } from '@cornerstonejs/core';
import { annotation } from '@cornerstonejs/tools';
import { keyImageStore } from '../keyImages/keyImageStore';
import { failed } from '../nonImage/imageState';
import { runsOf, sliceOfPoint } from './railMath';

export type RailData = {
  count: number;
  index: number;
  loaded: [number, number][];
  failed: number[];
  findings: number[];
  keys: number[];
};

const dot = (a: any, b: any) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const within = (count: number) => (i: number) => i >= 0 && i < count;
const unique = (list: number[]) => [...new Set(list)].sort((a, b) => a - b);

/** Whether a pane can hold more than one image, known before the first one comes. */
export function isStack(ds: any, viewport: any): boolean {
  if (!ds || ds.leniewerItem) return false;
  if (viewport?.type === 'volume3d') return false;
  const count = Number(ds.numImageFrames) || ds.instances?.length || 0;
  // A volume view without a volume throws when it is asked for its images.
  return count > 1 || (!viewport?.getAllVolumeIds && (viewport?.getImageIds?.()?.length ?? 0) > 1);
}

/** Findings of the open studies that are not hidden. */
function shownFindings(measurementService: any): any[] {
  return (measurementService.getMeasurements?.() ?? [])
    .filter((m: any) => m.isVisible !== false)
    .map((m: any) => annotation.state.getAnnotation(m.uid))
    .filter(Boolean);
}

function readStack(viewport: any, measurementService: any): RailData | undefined {
  const ids: string[] = viewport.getImageIds();
  if (ids.length < 2) return undefined;
  const at = new Map(ids.map((id, i) => [id, i]));
  const indexesOf = (list: (string | undefined)[]) => unique(list.flatMap(id => (id !== undefined && at.has(id) ? [at.get(id)!] : [])));
  return {
    count: ids.length,
    index: viewport.getTargetImageIdIndex(),
    loaded: runsOf(ids.map(id => cache.isLoaded(id))),
    failed: ids.flatMap((id, i) => (failed.has(id) ? [i] : [])),
    findings: indexesOf(shownFindings(measurementService).map(a => a.metadata?.referencedImageId)),
    keys: indexesOf(keyImageStore.list().map(k => k.imageId)),
  };
}

function readVolume(viewport: any, measurementService: any): RailData | undefined {
  const slices = csUtils.getImageSliceDataForVolumeViewport(viewport);
  const volume: any = cache.getVolume(viewport.getVolumeId());
  if (!slices || !volume || slices.numberOfSlices < 2) return undefined;
  const { numberOfSlices: count, imageIndex: index } = slices;
  const { focalPoint, viewPlaneNormal } = viewport.getCamera();
  const { spacingInNormalDirection: spacing } = csUtils.getTargetVolumeAndSpacingInNormalDir(viewport, viewport.getCamera());
  const sliceAt = (point: any) => sliceOfPoint(point, { focalPoint, viewPlaneNormal }, index, spacing);
  const ids: string[] = volume.imageIds;
  const k = volume.direction.slice(6, 9);
  const asAcquired = Math.abs(dot(k, viewPlaneNormal)) > 0.99;
  const isLoaded = (id: string) => cache.isLoaded(id);

  const findings = shownFindings(measurementService)
    .filter(a => a.metadata?.FrameOfReferenceUID === viewport.getFrameOfReferenceUID() && a.metadata.viewPlaneNormal && Math.abs(dot(a.metadata.viewPlaneNormal, viewPlaneNormal)) > 0.99)
    .flatMap(a => (a.data?.handles?.points?.[0] ? [sliceAt(a.data.handles.points[0])] : []));
  const found = { count, index, findings: unique(findings.filter(within(count))) };
  if (!asAcquired) {
    // Every slice crosses all images, so the part that has come is a share of the whole.
    const share = ids.filter(isLoaded).length / ids.length;
    return { ...found, loaded: share ? [[0, Math.round(share * (count - 1))]] : [], failed: [], keys: [] };
  }
  const sliceOf = (i: number) => sliceAt([0, 1, 2].map(a => volume.origin[a] + k[a] * volume.spacing[2] * i));
  const flags = new Array<boolean>(count).fill(false);
  ids.forEach((id, i) => isLoaded(id) && within(count)(sliceOf(i)) && (flags[sliceOf(i)] = true));
  const placed = (wanted: (id: string) => boolean) => unique(ids.flatMap((id, i) => (wanted(id) ? [sliceOf(i)] : [])).filter(within(count)));
  return { ...found, loaded: runsOf(flags), failed: placed(id => failed.has(id)), keys: placed(id => keyImageStore.has(id)) };
}

/** What the rail of a pane shows; undefined beside a single image or a 3D view. */
export function readRail(viewport: any, measurementService: any): RailData | undefined {
  if (!viewport || viewport.type === 'volume3d') return undefined;
  if (viewport.getAllVolumeIds) return viewport.getAllVolumeIds().length ? readVolume(viewport, measurementService) : undefined;
  return viewport.getImageIds ? readStack(viewport, measurementService) : undefined;
}

/** Which image a pane is on its way to at this moment, ahead of the next drawing. */
export const indexNow = (viewport: any): number => viewport?.getTargetImageIdIndex?.() ?? viewport?.getSliceIndex?.() ?? 0;
