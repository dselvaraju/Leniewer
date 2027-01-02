import { expect, test } from '@playwright/test';
import { middleOf, placeOnPicture } from '../../extensions/leniewer-core/src/findings/place';

const plane = { rows: 100, columns: 200, rowPixelSpacing: 1, columnPixelSpacing: 1, rowCosines: [1, 0, 0], columnCosines: [0, 1, 0], imagePositionPatient: [0.5, 0.5, 7] };

test('the middle of a finding: of its extent, the tip of an arrow, the centre of a circle', () => {
  expect(middleOf('Length', [[0, 0, 0], [10, 20, 0]])).toEqual([5, 10, 0]);
  expect(middleOf('PlanarFreehandROI', [[0, 0, 0], [1, 0, 0], [2, 0, 0], [10, 10, 0]])).toEqual([5, 5, 0]);
  expect(middleOf('ArrowAnnotate', [[1, 2, 3], [9, 9, 9]])).toEqual([1, 2, 3]);
  expect(middleOf('CircleROI', [[1, 2, 3], [9, 9, 9]])).toEqual([1, 2, 3]);
  expect(middleOf('Length', [])).toBeUndefined();
  expect(middleOf('Length', undefined)).toBeUndefined();
});

test('the place on the picture of a whole image, which is centred on a square', () => {
  expect(placeOnPicture([100, 50, 7], plane)).toEqual([0.5, 0.5]);
  expect(placeOnPicture([0, 0, 7], plane)).toEqual([0, 0.25]);
  expect(placeOnPicture([200, 100, 7], plane)).toEqual([1, 0.75]);
  // Pixels twice as high as wide make this image square.
  expect(placeOnPicture([0, 0, 7], { ...plane, rowPixelSpacing: 2, imagePositionPatient: [0.5, 1, 7] })).toEqual([0, 0]);
  // An image that lies another way in the body: down is towards the feet.
  expect(placeOnPicture([3, 50, -25], { ...plane, rowCosines: [0, 1, 0], columnCosines: [0, 0, -1], imagePositionPatient: [3, 0.5, -0.5] })).toEqual([0.25, 0.375]);
});

test('no place where it is not known, or off the image', () => {
  expect(placeOnPicture(undefined, plane)).toBeUndefined();
  expect(placeOnPicture([1, 1, 7], undefined)).toBeUndefined();
  expect(placeOnPicture([-5, 1, 7], plane)).toBeUndefined();
  expect(placeOnPicture([1, 101, 7], plane)).toBeUndefined();
});
