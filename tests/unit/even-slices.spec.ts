import { expect, test } from '@playwright/test';
import { sliceError, unevenSlices } from '../../extensions/leniewer-core/src/toolbar/evenSlices';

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
  expect(sliceError([{}, {}, {}])).toBe(0);
  expect(sliceError(at([0, 5]))).toBe(0);
});
