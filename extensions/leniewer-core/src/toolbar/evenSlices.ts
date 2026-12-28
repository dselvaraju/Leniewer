/**
 * The engine builds a volume with every slice the same distance apart. When
 * slices are missing from the archive, or their spacing changes, that moves
 * what they show: uptake was drawn 27 mm from its place. It also stacks them
 * straight, which moves the slices of a tilted gantry sideways. Such a series is
 * read slice by slice and never built into a volume.
 */

const numbers = (v: any, n: number): number[] | undefined => {
  const list = Array.from(v ?? [], Number);
  return list.length === n && list.every(Number.isFinite) ? list : undefined;
};

/** Sideways drift from the first slice, in mm, that is taken for rounding. */
const DRIFT = 2;

type Misfit = { slices: number; sideways: number };
const FITS: Misfit = { slices: 0, sideways: 0 };

/** How far the worst slice would be drawn from its true place: along the stack in slices, sideways in mm. Zero when that can't be told. */
export function misfit(instances: any[]): Misfit {
  if (!instances || instances.length < 3) return FITS;
  const o = numbers(instances[0].ImageOrientationPatient, 6);
  if (!o) return FITS;
  const n = [o[1] * o[5] - o[2] * o[4], o[2] * o[3] - o[0] * o[5], o[0] * o[4] - o[1] * o[3]];
  const at: { z: number; side: number[] }[] = [];
  for (const instance of instances) {
    const p = numbers(instance.ImagePositionPatient, 3);
    const own = numbers(instance.ImageOrientationPatient, 6);
    // Localizers and several stacks in one series: not a volume in the first place.
    if (!p || !own || own.some((v, i) => Math.abs(v - o[i]) > 0.01)) return FITS;
    const z = p[0] * n[0] + p[1] * n[1] + p[2] * n[2];
    at.push({ z, side: p.map((v, i) => v - z * n[i]) });
  }
  at.sort((a, b) => a.z - b.z);
  const first = at[0];
  const last = at[at.length - 1];
  const steps = at.slice(1).map(({ z }, i) => z - at[i].z);
  const usual = [...steps].sort((a, b) => a - b)[Math.floor(steps.length / 2)];
  if (!(usual > 0.01)) return FITS;
  const even = (last.z - first.z) / (at.length - 1);
  return {
    slices: Math.max(...at.map(({ z }, i) => Math.abs(z - first.z - i * even))) / usual,
    sideways: Math.max(...at.map(({ side }) => Math.hypot(...side.map((v, i) => v - first.side[i])))),
  };
}

/** Beyond half a slice a finding would be shown on the wrong slice. */
export function unevenSlices(instances: any[]): boolean {
  const { slices, sideways } = misfit(instances);
  return slices > 0.5 || sideways > DRIFT;
}

const first = (sequence: any) => (Array.isArray(sequence) ? sequence[0] : sequence);

/** The slices of a series: its images, or the frames of an enhanced multiframe image. */
export function slicesOf(instances: any[] = []): any[] {
  return instances.flatMap(instance => {
    const frames = instance?.PerFrameFunctionalGroupsSequence;
    if (!(Number(instance?.NumberOfFrames) > 1) || !frames) return [instance];
    const shared = first(instance.SharedFunctionalGroupsSequence);
    return Array.from(frames as ArrayLike<any>, frame => ({
      ImagePositionPatient: (first(frame?.PlanePositionSequence) ?? first(shared?.PlanePositionSequence))?.ImagePositionPatient,
      ImageOrientationPatient: (first(frame?.PlaneOrientationSequence) ?? first(shared?.PlaneOrientationSequence))?.ImageOrientationPatient,
    }));
  });
}

/**
 * The engine takes any enhanced multiframe image for a volume, whatever its
 * frames are. Only frames that are all parallel, each at a place of its own,
 * make one: not a localizer, nor several echoes, phases or time points.
 */
export function stackedFrames(instance: any): boolean {
  const frames = slicesOf([instance]);
  // The engine reads the position of the whole image first, so every frame would lie there.
  if (frames[0] === instance || instance.ImagePositionPatient) return false;
  const o = numbers(frames[0].ImageOrientationPatient, 6);
  if (!o) return false;
  const n = [o[1] * o[5] - o[2] * o[4], o[2] * o[3] - o[0] * o[5], o[0] * o[4] - o[1] * o[3]];
  const zs: number[] = [];
  for (const frame of frames) {
    const p = numbers(frame.ImagePositionPatient, 3);
    const own = numbers(frame.ImageOrientationPatient, 6);
    if (!p || !own || own.some((v, i) => Math.abs(v - o[i]) > 0.01)) return false;
    zs.push(p[0] * n[0] + p[1] * n[1] + p[2] * n[2]);
  }
  zs.sort((a, b) => a - b);
  return zs.slice(1).every((z, i) => z - zs[i] > 0.01);
}

/** SPECT keeps its geometry elsewhere, and the engine does check that it is a reconstructed one. */
const needsStackedFrames = (instance: any) => Number(instance?.NumberOfFrames) > 1 && instance.Modality !== 'NM';

/** Marks each such series as it arrives, before anything is arranged on screen. */
export function markUnevenSeries(displaySetService: any) {
  const mark = (sets: any[] = []) =>
    sets.forEach(ds => {
      // Also where the engine refused by itself, so that every way to a volume knows, and says why.
      if (!ds || ds.isOverlayDisplaySet) return;
      const instances: any[] = ds.instances ?? ds.images ?? [];
      if (instances.some(i => needsStackedFrames(i) && !stackedFrames(i))) ds.isReconstructable = false;
      if (unevenSlices(slicesOf(instances))) {
        ds.isReconstructable = false;
        ds.unevenSlices = true;
      }
    });
  mark(displaySetService.getActiveDisplaySets());
  const { unsubscribe } = displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, (evt: any) => mark(evt?.displaySetsAdded));
  return unsubscribe;
}
