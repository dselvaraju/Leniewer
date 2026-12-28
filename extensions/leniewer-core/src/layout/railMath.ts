/** Room above and below the track, so that the thumb is whole at both ends. */
export const RAIL_END = 14;
/** Half the height of the thumb. */
export const THUMB = 14;
/** A press this close to a mark means the mark. */
const NEAR = 4;

/** Where image `index` stands, in pixels from the top; the first image is at the top. */
export const indexToY = (index: number, count: number, height: number): number =>
  RAIL_END + (count > 1 ? index / (count - 1) : 0) * Math.max(0, height - 2 * RAIL_END);

export const yToIndex = (y: number, count: number, height: number): number => {
  const share = (y - RAIL_END) / Math.max(1, height - 2 * RAIL_END);
  return Math.round(Math.max(0, Math.min(1, share)) * (count - 1));
};

/** The image a press means: a mark within reach, otherwise the image at that height. */
export function pressedIndex(y: number, marks: number[], count: number, height: number): number {
  const reach = marks.map(m => ({ m, d: Math.abs(indexToY(m, count, height) - y) })).filter(x => x.d <= NEAR);
  return reach.length ? reach.reduce((a, b) => (b.d < a.d ? b : a)).m : yToIndex(y, count, height);
}

/** Images next to each other that are alike, as [first, last]. */
export function runsOf(flags: boolean[]): [number, number][] {
  const runs: [number, number][] = [];
  flags.forEach((on, i) => {
    if (!on) return;
    const last = runs[runs.length - 1];
    if (last && last[1] === i - 1) last[1] = i;
    else runs.push([i, i]);
  });
  return runs;
}

/** A share of the images as a part of the rail; the whole rail only when every one of them has come. */
export const shareRun = (have: number, all: number, count: number): [number, number][] =>
  have ? [[0, have >= all ? count - 1 : Math.min(count - 2, Math.floor((have / all) * (count - 1)))]] : [];

/** What a key does on the rail, or undefined when it is not one of its keys. */
export function keyToIndex(key: string, index: number, count: number): number | undefined {
  const to = { ArrowUp: index - 1, ArrowDown: index + 1, PageUp: index - 10, PageDown: index + 10, Home: 0, End: count - 1 }[key];
  return to === undefined ? undefined : Math.max(0, Math.min(count - 1, to));
}

type Vec = ArrayLike<number>;
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The slice of a reformatted view that a point in the patient lies on. */
export const sliceOfPoint = (point: Vec, view: { focalPoint: Vec; viewPlaneNormal: Vec }, index: number, spacing: number): number =>
  index + Math.round((dot(point, view.viewPlaneNormal) - dot(view.focalPoint, view.viewPlaneNormal)) / spacing);
