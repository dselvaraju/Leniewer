type Vec = ArrayLike<number>;
export type Plane = { rows: number; columns: number; rowPixelSpacing?: number | null; columnPixelSpacing?: number | null; rowCosines: Vec; columnCosines: Vec; imagePositionPatient: Vec };

/** Tools whose first point is the place meant: the tip of an arrow, the centre of a circle. */
const FIRST_POINT = new Set(['ArrowAnnotate', 'CircleROI']);

/** The middle of what was drawn, in space. */
export function middleOf(tool: string, points?: Vec[] | null): number[] | undefined {
  const all = (points ?? []).filter(p => [0, 1, 2].every(i => Number.isFinite(p?.[i])));
  if (!all.length) return undefined;
  const used = FIRST_POINT.has(tool) ? all.slice(0, 1) : all;
  return [0, 1, 2].map(i => {
    const along = used.map(p => p[i]);
    return (Math.min(...along) + Math.max(...along)) / 2;
  });
}

/**
 * Where a place in space is on a square picture that shows the whole image, as
 * parts of its side from the top left. Undefined off the image, or where the
 * image's own place is not known.
 */
export function placeOnPicture(point: number[] | undefined, plane?: Plane): [number, number] | undefined {
  if (!point || !plane?.rows || !plane.columns || !plane.imagePositionPatient || !plane.rowCosines || !plane.columnCosines) return undefined;
  const across = plane.columnPixelSpacing || 1;
  const down = plane.rowPixelSpacing || 1;
  const from = [0, 1, 2].map(i => point[i] - plane.imagePositionPatient[i]);
  const along = (cosines: Vec) => from.reduce((sum, v, i) => sum + v * cosines[i], 0);
  // The position given is that of the middle of the first pixel.
  const x = along(plane.rowCosines) + across / 2;
  const y = along(plane.columnCosines) + down / 2;
  const [width, height] = [plane.columns * across, plane.rows * down];
  if (!(x >= 0 && x <= width && y >= 0 && y <= height)) return undefined;
  const side = Math.max(width, height);
  return [0.5 + (x - width / 2) / side, 0.5 + (y - height / 2) / side];
}
