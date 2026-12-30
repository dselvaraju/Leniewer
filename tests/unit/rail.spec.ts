import { expect, test } from '@playwright/test';
import { indexToY, keyToIndex, pressedIndex, runsOf, shareRun, sliceOfPoint, yToIndex } from '../../extensions/leniewer-core/src/layout/railMath';

test('rail: first image at the top, last at the bottom, and back', () => {
  expect([0, 50, 100].map(i => indexToY(i, 101, 228))).toEqual([14, 114, 214]);
  expect([-5, 14, 114, 214, 900].map(y => yToIndex(y, 101, 228))).toEqual([0, 0, 50, 100, 100]);
  expect(indexToY(0, 1, 228)).toBe(14);
  for (const i of [0, 7, 238]) expect(yToIndex(indexToY(i, 239, 696), 239, 696)).toBe(i);
});

test('rail: a press within 4 px of a mark means the mark', () => {
  expect(pressedIndex(114 + 4, [50], 1001, 228)).toBe(50 + yToIndex(118, 1001, 228) - 50);
  expect(pressedIndex(24 + 4, [50], 1001, 228)).toBe(50);
  expect(pressedIndex(24 + 5, [50], 1001, 228)).toBe(75);
  expect(pressedIndex(26, [50, 65], 1001, 228)).toBe(65);
});

test('rail: loaded images join into runs', () => {
  expect(runsOf([true, true, false, true, false, false, true, true])).toEqual([[0, 1], [3, 3], [6, 7]]);
  expect(runsOf([])).toEqual([]);
});

test('rail: keys stop at both ends', () => {
  expect(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'w'].map(k => keyToIndex(k, 5, 20))).toEqual([4, 6, 0, 15, 0, 19, undefined]);
  expect(keyToIndex('ArrowDown', 19, 20)).toBe(19);
});

test('rail: the slice a point lies on, in either direction', () => {
  const view = { focalPoint: [0, 0, 100], viewPlaneNormal: [0, 0, -1] };
  expect(sliceOfPoint([5, 9, 85], view, 40, 2.5)).toBe(46);
  expect(sliceOfPoint([5, 9, 110], view, 40, 2.5)).toBe(36);
});

test('rail: a share of the images never fills it before the last one has come', () => {
  expect(shareRun(0, 200, 100)).toEqual([]);
  expect(shareRun(1, 200, 100)).toEqual([[0, 0]]);
  expect(shareRun(100, 200, 101)).toEqual([[0, 50]]);
  expect(shareRun(199, 200, 100)).toEqual([[0, 98]]);
  expect(shareRun(200, 200, 100)).toEqual([[0, 99]]);
  expect(shareRun(999, 1000, 2)).toEqual([[0, 0]]);
});
