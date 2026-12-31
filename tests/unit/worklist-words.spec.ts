import { expect, test } from '@playwright/test';
import { forPicture, withoutImages } from '../../extensions/leniewer-core/src/worklist/studyPictures';
import { shortModalities } from '../../extensions/leniewer-core/src/worklist/modalities';

const series = (uid: string, modality: string, number: number, name = '') => ({ uid, modality, number, name });

test('the picture of a study is its first image series, a planning view last, a report never', () => {
  const all = [series('sr', 'SR', 1), series('scout', 'CT', 2, 'Topogram 0.6'), series('b', 'CT', 9, 'Lung'), series('a', 'CT', 3, 'Soft tissue'), series('ko', 'KO', 0)];
  expect(forPicture(all).map(s => s.uid)).toEqual(['a', 'b', 'scout']);
  expect(forPicture([series('sr', 'SR', 1)])).toEqual([]);
});

test('a study is said to have no images only when none of its modalities can be one', () => {
  expect(withoutImages('ECG')).toBe('ECG');
  expect(withoutImages('KO\\SR')).toBe('SR');
  expect(withoutImages('CT\\SR')).toBeUndefined();
  expect(withoutImages('OT')).toBeUndefined();
  // Not stated: it is asked for.
  expect(withoutImages('')).toBeUndefined();
});

test('three modality tags at most, the rest counted', () => {
  expect(shortModalities('CT\\PT\\SR\\SEG\\ECG')).toMatchObject({ shown: ['CT', 'PT', 'SR'], more: 2 });
});
