import { expect, test } from '@playwright/test';
import { frameOf, imageName, placeOf } from '../../extensions/leniewer-core/src/keyImages/frames';

const file = (sop: string, frames?: number) => ({ SOPInstanceUID: sop, NumberOfFrames: frames, imageId: `wadors:/studies/1/series/2/instances/${sop}/frames/1` });
const sets = [
  { SeriesInstanceUID: '2', images: [file('a'), file('b'), file('c')] },
  { SeriesInstanceUID: '3', images: [file('m', 60)] },
  { SeriesInstanceUID: '3', images: [file('n', 80)] },
];

test('a stored image is found by its file, a frame by its file and number', () => {
  expect(placeOf(sets, '2', 'b')).toMatchObject({ index: 1, imageId: sets[0].images[1].imageId });
  expect(placeOf(sets, '2', 'b')!.frame).toBeUndefined();
  const place = placeOf(sets, '3', 'n', 46)!;
  expect(place).toMatchObject({ index: 45, frame: 46, ds: sets[2] });
  expect(frameOf(place.imageId)).toBe(46);
});

test('a file that is not loaded is not taken for the first image', () => {
  expect(placeOf(sets, '3', 'gone', 5)).toBeUndefined();
  expect(placeOf(sets, '9', 'a')).toBeUndefined();
});

test('the frames of a file of the device are read from its id too', () => {
  expect(frameOf('dicomfile:3?frame=7')).toBe(7);
  expect(frameOf('dicomfile:3')).toBeUndefined();
  const local = [{ SeriesInstanceUID: '3', images: [{ SOPInstanceUID: 'm', NumberOfFrames: 30, imageId: 'dicomfile:3' }] }];
  expect(placeOf(local, '3', 'm', 12)).toMatchObject({ imageId: 'dicomfile:3?frame=12', index: 11, frame: 12 });
  expect(placeOf(local, '3', 'm')).toMatchObject({ imageId: 'dicomfile:3?frame=1', index: 0 });
});

test('an image is named by its number, a frame also by its own', () => {
  expect(imageName({ instanceNumber: 12, imageIndex: 3 })).toBe('Im 12');
  expect(imageName({ imageIndex: 3 })).toBe('Im 4');
  expect(imageName({ instanceNumber: 140, imageIndex: 45, frame: 46 })).toBe('Im 140 frame 46');
});
