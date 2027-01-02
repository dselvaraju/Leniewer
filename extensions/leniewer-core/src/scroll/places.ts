/**
 * Where the images of a series lie in space, and which one lies at a place.
 * A place is the middle of an image, measured across the slices in mm. Never
 * the image number: series have other steps, other directions and gaps.
 */
export type Vec = [number, number, number];
/** One image as its file describes it. */
export type Plane = { frame?: string; origin: Vec; row: Vec; column: Vec; /** Size along the row and along the column, in mm. */ size: [number, number] };
export type Stack = {
  /** What its places are measured in: a frame of reference, else the series for itself. */
  frame: string;
  normal: Vec;
  /** The middle of each image, in the order of the pane. */
  middles: Vec[];
  /** The middle of them all. */
  centre: Vec;
  /** The usual distance from one slice to the next. */
  step: number;
};
export type NoStack = 'noPosition' | 'samePlace' | 'otherPlane';

/** Slices lie in the same plane up to this angle. */
const SAME_PLANE = Math.cos((10 * Math.PI) / 180);
/** Within one series only rounding is allowed. */
const PARALLEL = Math.cos((1 * Math.PI) / 180);
/** Nearer than this, in mm, two images are at one place. */
const ONE_PLACE = 0.01;

export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const plus = (a: Vec, b: Vec, times = 1): Vec => [a[0] + b[0] * times, a[1] + b[1] * times, a[2] + b[2] * times];
export const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const isVec = (v: unknown): v is Vec => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

export const samePlane = (a: Vec, b: Vec) => Math.abs(dot(a, b)) >= SAME_PLANE;

export const centreOf = (middles: Vec[]): Vec => middles.reduce<Vec>((sum, m) => plus(sum, m, 1 / middles.length), [0, 0, 0]);

/** The places of a series, or why its images have none to go by. `own` stands for a missing frame of reference. */
export function stackOf(planes: (Plane | undefined)[], own: string): Stack | NoStack {
  const all = planes.filter((p): p is Plane => !!p && [p.origin, p.row, p.column].every(isVec) && p.size.every(Number.isFinite));
  if (!all.length || all.length < planes.length) return 'noPosition';
  const normals = all.map(p => cross(p.row, p.column));
  const long = Math.hypot(...normals[0]);
  if (Math.abs(long - 1) > 0.01) return 'noPosition';
  if (normals.some(n => dot(n, normals[0]) < PARALLEL)) return 'otherPlane';
  const normal = normals[0].map(v => v / long) as Vec;
  const middles = all.map(p => plus(plus(p.origin, p.row, p.size[0] / 2), p.column, p.size[1] / 2));
  const sorted = middles.map(m => dot(m, normal)).sort((a, b) => a - b);
  const steps = sorted.slice(1).map((v, i) => v - sorted[i]);
  if (steps.some(s => s < ONE_PLACE)) return 'samePlace';
  steps.sort((a, b) => a - b);
  const frames = new Set(all.map(p => p.frame));
  const [frame] = frames;
  return { frame: frames.size === 1 && frame ? frame : own, normal, middles, centre: centreOf(middles), step: steps[Math.floor((steps.length - 1) / 2)] ?? 0 };
}

/** The slice that lies nearest to a point, or undefined where the series has none: past its end, or in a gap. Of two as near, the one further along the normal, or the other with `back`. */
export function sliceAt(stack: Stack, point: Vec, back = false): number | undefined {
  const wanted = dot(point, stack.normal);
  let best = 0;
  let off = Infinity;
  stack.middles.forEach((m, i) => {
    const far = dot(m, stack.normal) - wanted;
    const d = Math.abs(far);
    if (d < off - 1e-6 || (d < off + 1e-6 && far > 0 !== back)) [best, off] = [i, d];
  });
  return off <= stack.step / 2 + 1e-3 ? best : undefined;
}
