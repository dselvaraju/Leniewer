import { metaData } from '@cornerstonejs/core';

/**
 * Hangs every mammogram chest wall to chest wall: right-breast images with
 * the chest wall on the right edge of their viewport, left-breast images on
 * the left edge, so a right and a left image side by side meet in the middle.
 *
 * Modalities do not all store the image the same way round, so the image's
 * PatientOrientation decides: its first value is the direction of the rows,
 * and P (posterior) means the chest wall is at the image's right. When it is
 * on the wrong side the image is mirrored, as dedicated mammography
 * workstations do.
 *
 * Applied whenever a viewport is given its images (protocol stages, drag and
 * drop), not on the reader's own flips and pans afterwards.
 */
const first = (v: any) => (Array.isArray(v) ? v[0] : typeof v === 'string' ? v.split('\\')[0] : undefined);

export function chestWallIsRight(instance: any): boolean | undefined {
  const row = String(first(instance?.PatientOrientation) ?? '').toUpperCase();
  if (row.startsWith('P')) return true;
  if (row.startsWith('A')) return false;
  return undefined;
}

export function laterality(instance: any): 'R' | 'L' | undefined {
  const v = String(first(instance?.ImageLaterality ?? instance?.Laterality) ?? '').toUpperCase();
  return v === 'R' || v === 'L' ? v : undefined;
}

/** What to do with a mammogram: mirror it, and which edge its chest wall goes to. */
export function mammoPlacement(instance: any) {
  if (instance?.Modality !== 'MG') return undefined;
  const lat = laterality(instance);
  if (!lat) return undefined;
  const wantRight = lat === 'R';
  const isRight = chestWallIsRight(instance) ?? wantRight;
  return { flipHorizontal: isRight !== wantRight, chestWallRight: wantRight };
}

/**
 * Pans the image so its chest-wall edge sits on the viewport's left or right
 * edge. Works in canvas space, so it holds whether or not the image is mirrored.
 */
function alignChestWall(viewport: any, toRight: boolean) {
  const data = viewport.getImageData?.();
  const dims = data?.dimensions;
  if (!data?.imageData || !dims) return;
  const ends = [
    [-0.5, (dims[1] - 1) / 2, 0],
    [dims[0] - 0.5, (dims[1] - 1) / 2, 0],
  ].map(ijk => viewport.worldToCanvas(data.imageData.indexToWorld(ijk)));
  const y = ends[0][1];
  const xs = ends.map(p => p[0]);
  const current = toRight ? Math.max(...xs) : Math.min(...xs);
  const target = toRight ? viewport.canvas.clientWidth : 0;
  const a = viewport.canvasToWorld([current, y]);
  const b = viewport.canvasToWorld([target, y]);
  const shift = [0, 1, 2].map(i => a[i] - b[i]);
  const { focalPoint, position } = viewport.getCamera();
  viewport.setCamera({
    focalPoint: focalPoint.map((v: number, i: number) => v + shift[i]),
    position: position.map((v: number, i: number) => v + shift[i]),
  });
}

export function installMammoOrientation({ servicesManager }) {
  const { cornerstoneViewportService } = servicesManager.services;

  const apply = (viewportId: string) => {
    const viewport: any = cornerstoneViewportService.getCornerstoneViewport(viewportId);
    const imageId: string | undefined = viewport?.getCurrentImageId?.();
    if (!imageId || typeof viewport.worldToCanvas !== 'function') return;
    const placement = mammoPlacement(metaData.get('instance', imageId));
    if (!placement) return;
    viewport.setCamera({ flipHorizontal: placement.flipHorizontal });
    alignChestWall(viewport, placement.chestWallRight);
    viewport.render();
  };

  const subs = [
    cornerstoneViewportService.subscribe(cornerstoneViewportService.EVENTS.VIEWPORT_DATA_CHANGED, ({ viewportId }) =>
      // After the engine has set the image and its initial camera.
      requestAnimationFrame(() => apply(viewportId))
    ),
  ];
  return () => {
    subs.forEach(s => s.unsubscribe());
  };
}
