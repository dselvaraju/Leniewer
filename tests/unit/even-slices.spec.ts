import { expect, test } from '@playwright/test';
import { misfit, slicesOf, stackedFrames, unevenSlices } from '../../extensions/leniewer-core/src/toolbar/evenSlices';

const at = (zs: number[]) => zs.map(z => ({ ImageOrientationPatient: [1, 0, 0, 0, 1, 0], ImagePositionPatient: [0, 0, z] }));
const even = (n: number, step: number) => Array.from({ length: n }, (_, i) => i * step);

test('an even series can be a volume, in any order and with rounded positions', () => {
  expect(unevenSlices(at(even(200, 1.25)))).toBe(false);
  expect(unevenSlices(at(even(200, 1.25).reverse()))).toBe(false);
  expect(unevenSlices(at(even(300, 0.7).map(z => Number(z.toFixed(1)))))).toBe(false);
});

test('slices missing in the middle move the others, at the ends they do not', () => {
  const zs = even(239, 4.25);
  expect(unevenSlices(at([...zs.slice(0, 100), ...zs.slice(117)]))).toBe(true);
  expect(unevenSlices(at([...zs.slice(0, 100), ...zs.slice(101)]))).toBe(true);
  expect(unevenSlices(at(zs.slice(17)))).toBe(false);
});

test('a series whose spacing changes is uneven', () => {
  expect(unevenSlices(at([...even(10, 2.5), ...even(10, 5).map(z => 25 + z)]))).toBe(true);
});

test('without positions nothing is claimed', () => {
  expect(misfit([{}, {}, {}])).toEqual({ slices: 0, sideways: 0 });
  expect(unevenSlices(at([0, 5]))).toBe(false);
});

test('a tilted gantry moves the slices sideways', () => {
  const tilt = (20 * Math.PI) / 180;
  const orientation = [1, 0, 0, 0, Math.cos(tilt), -Math.sin(tilt)];
  expect(unevenSlices(even(30, 5).map(z => ({ ImageOrientationPatient: orientation, ImagePositionPatient: [0, 0, z] })))).toBe(true);
  // An oblique stack that goes straight along its own normal is fine.
  const n = [0, Math.sin(tilt), Math.cos(tilt)];
  expect(unevenSlices(even(30, 5).map(d => ({ ImageOrientationPatient: orientation, ImagePositionPatient: n.map(v => v * d) })))).toBe(false);
});

test('a localizer in several directions is not called uneven', () => {
  const list = at([0, 10, 20, 90]);
  list[3].ImageOrientationPatient = [0, 1, 0, 0, 0, 1];
  expect(unevenSlices(list)).toBe(false);
});

test('the frames of an enhanced image are checked like slices', () => {
  const enhanced = (zs: number[], many: boolean) => [
    {
      NumberOfFrames: zs.length,
      SharedFunctionalGroupsSequence: many ? [{ PlaneOrientationSequence: [{ ImageOrientationPatient: [1, 0, 0, 0, 1, 0] }] }] : { PlaneOrientationSequence: { ImageOrientationPatient: [1, 0, 0, 0, 1, 0] } },
      PerFrameFunctionalGroupsSequence: zs.map(z => ({ PlanePositionSequence: many ? [{ ImagePositionPatient: [0, 0, z] }] : { ImagePositionPatient: [0, 0, z] } })),
    },
  ];
  const zs = even(200, 2.5);
  for (const many of [true, false]) {
    expect(unevenSlices(slicesOf(enhanced(zs, many)))).toBe(false);
    expect(unevenSlices(slicesOf(enhanced([...zs.slice(0, 90), ...zs.slice(110)], many)))).toBe(true);
  }
  expect(slicesOf(at(zs))).toHaveLength(200);
});

test('only parallel frames, each at its own place, make a volume of an enhanced image', () => {
  const image = (frames: any[], more = {}) => ({
    NumberOfFrames: frames.length,
    PerFrameFunctionalGroupsSequence: frames.map(f => ({ PlanePositionSequence: [{ ImagePositionPatient: f.ImagePositionPatient }], PlaneOrientationSequence: [{ ImageOrientationPatient: f.ImageOrientationPatient }] })),
    ...more,
  });
  const stack = at(even(40, 2.5));
  const turned = { ...stack[5], ImageOrientationPatient: [0, 1, 0, 0, 0, -1] };
  expect(stackedFrames(image(stack))).toBe(true);
  expect(stackedFrames(image(stack.flatMap(f => [f, f])))).toBe(false);
  expect(stackedFrames(image([...stack, ...stack]))).toBe(false);
  expect(stackedFrames(image([...stack.slice(0, 5), turned, ...stack.slice(6)]))).toBe(false);
  expect(stackedFrames(image([...stack.slice(0, 5), {}, ...stack.slice(6)]))).toBe(false);
  expect(stackedFrames(image(stack, { ImagePositionPatient: [0, 0, 0] }))).toBe(false);
  expect(stackedFrames({ NumberOfFrames: 40 })).toBe(false);
});

test('SPECT makes a volume only when its frames are the slices in order', () => {
  const spect = (type: string, slices: number[] | undefined, more = {}) => ({ Modality: 'NM', NumberOfFrames: 40, ImageType: ['ORIGINAL', 'PRIMARY', type, 'EMISSION'], SpacingBetweenSlices: 2.5, SliceVector: slices, ...more });
  const slices = even(40, 1).map(i => i + 1);
  const gates = slices.map(i => ((i - 1) % 20) + 1);
  expect(stackedFrames(spect('RECON TOMO', slices))).toBe(true);
  expect(stackedFrames(spect('RECON TOMO', slices, { ImageType: 'ORIGINAL\\PRIMARY\\RECON TOMO\\EMISSION' }))).toBe(true);
  expect(stackedFrames(spect('RECON GATED TOMO', gates))).toBe(false);
  expect(stackedFrames(spect('RECON TOMO', gates))).toBe(false);
  expect(stackedFrames(spect('RECON TOMO', [...slices].reverse()))).toBe(false);
  expect(stackedFrames(spect('RECON TOMO', undefined))).toBe(false);
  expect(stackedFrames(spect('RECON TOMO', slices, { SpacingBetweenSlices: undefined }))).toBe(false);
  expect(stackedFrames(spect('TOMO', slices))).toBe(false);
});
