import { utilities } from '@cornerstonejs/core';
import { ProbeTool } from '@cornerstonejs/tools';

let installed = false;

/**
 * The pixel value under a probe, on every image of a stack.
 *
 * The probe turns the depth of its point into the number of the image in the
 * stack before it reads the pixel. What it reads from holds that one image, so
 * on all but the first it read past the end and wrote no value. It also takes
 * the number from the first pane with the series, which may show another image.
 *
 * Here one image is read at depth 0, and the point, which the engine keeps and
 * writes beside the value, gets the number of the image it lies on. Volumes
 * hold all their slices and stay as they are.
 */
export function installProbeValue() {
  if (installed) return;
  installed = true;
  const proto = ProbeTool.prototype as any;
  const ofEngine = proto.getTargetImageData;
  proto.getTargetImageData = function (targetId: string) {
    const image = ofEngine.call(this, targetId);
    if (!image?.voxelManager || !targetId.startsWith('imageId:')) return image;
    const imageId = targetId.slice('imageId:'.length);
    const shown = utilities.getViewportsWithImageURI(utilities.imageIdToURI(imageId)).find(v => v.getCurrentImageId() === imageId);
    const getAtIJKPoint = (point: number[]) => {
      if (shown) point[2] = shown.getCurrentImageIdIndex();
      return image.voxelManager.getAtIJKPoint([point[0], point[1], 0]);
    };
    return { ...image, voxelManager: { getAtIJKPoint } };
  };
}
