/**
 * The engine builds a volume with every slice the same distance apart. When
 * slices are missing from the archive, or their spacing changes, that moves
 * what they show: uptake was drawn 27 mm from its place. Such a series is read
 * slice by slice and never built into a volume.
 */

const numbers = (v: any, n: number): number[] | undefined => {
  const list = Array.from(v ?? [], Number);
  return list.length === n && list.every(Number.isFinite) ? list : undefined;
};

/** How far, in slices, a slice would be drawn from its true place. 0 when that can't be told. */
export function sliceError(instances: any[]): number {
  if (!instances || instances.length < 3) return 0;
  const o = numbers(instances[0].ImageOrientationPatient, 6);
  if (!o) return 0;
  const n = [o[1] * o[5] - o[2] * o[4], o[2] * o[3] - o[0] * o[5], o[0] * o[4] - o[1] * o[3]];
  const at: number[] = [];
  for (const instance of instances) {
    const p = numbers(instance.ImagePositionPatient, 3);
    if (!p) return 0;
    at.push(p[0] * n[0] + p[1] * n[1] + p[2] * n[2]);
  }
  at.sort((a, b) => a - b);
  const steps = at.slice(1).map((z, i) => z - at[i]);
  const usual = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)];
  if (!(usual > 0.01)) return 0;
  const even = (at[at.length - 1] - at[0]) / (at.length - 1);
  return Math.max(...at.map((z, i) => Math.abs(z - at[0] - i * even))) / usual;
}

/** Half a slice: beyond it a finding would be shown on the wrong slice. */
export const unevenSlices = (instances: any[]) => sliceError(instances) > 0.5;

/** Marks each such series as it arrives, before anything is arranged on screen. */
export function markUnevenSeries(displaySetService: any) {
  const mark = (sets: any[] = []) =>
    sets.forEach(ds => {
      if (ds?.isReconstructable && unevenSlices(ds.instances ?? ds.images)) {
        ds.isReconstructable = false;
        ds.unevenSlices = true;
      }
    });
  mark(displaySetService.getActiveDisplaySets());
  const { unsubscribe } = displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, (evt: any) => mark(evt?.displaySetsAdded));
  return unsubscribe;
}
