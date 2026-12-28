import { expect, test } from '@playwright/test';
import { misfit, unevenSlices } from '../../extensions/leniewer-core/src/toolbar/evenSlices';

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
