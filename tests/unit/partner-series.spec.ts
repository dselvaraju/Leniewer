import { expect, test } from '@playwright/test';
import { Candidate, partnerSeries } from '../../extensions/leniewer-core/src/layout/partnerSeries';

const ct = (uid: string, more: Partial<Candidate> = {}): Candidate => ({ uid, modality: 'CT', normal: [0, 0, 1], description: 'Axial', thickness: 5, images: 100, ...more });

test('beside a series goes the one of the same modality and plane, then the same name, then the nearest thickness', () => {
  const of = ct('now', { description: 'Lung 1.0', thickness: 1 });
  expect(partnerSeries(of, [ct('pet', { modality: 'PT' }), ct('sag', { normal: [1, 0, 0] })])).toBeUndefined();
  expect(partnerSeries(of, [ct('five'), ct('two', { thickness: 2 }), ct('none', { thickness: undefined })])).toBe('two');
  expect(partnerSeries(of, [ct('one', { thickness: 1 }), ct('lung', { description: 'LUNG  1,0', thickness: 3 })])).toBe('lung');
  // A plane the file does not name is no reason against it; a scout is.
  expect(partnerSeries(of, [ct('scout', { images: 1, description: 'Lung 1.0' }), ct('a', { normal: undefined })])).toBe('a');
  // A right breast never goes beside a left one.
  const breast = (uid: string, view?: string) => ct(uid, { modality: 'MG', normal: undefined, images: 1, description: '', view });
  expect(partnerSeries(breast('now', 'R CC'), [breast('l', 'L CC'), breast('m', 'R MLO')])).toBeUndefined();
  expect(partnerSeries(breast('now', 'R CC'), [breast('l', 'L CC'), breast('r', 'R CC')])).toBe('r');
  expect(partnerSeries(of, [ct('report', { images: 0 })])).toBeUndefined();
  // A hand is no partner for a chest, whatever the view.
  const film = (uid: string, body?: string) => ct(uid, { modality: 'DX', normal: undefined, images: 1, view: 'front', body });
  expect(partnerSeries(film('now', 'CHEST'), [film('h', 'HAND')])).toBeUndefined();
  expect(partnerSeries(film('now', 'CHEST'), [film('h', 'HAND'), film('c', 'Chest PA')])).toBe('c');
  expect(partnerSeries(film('now', 'CHEST'), [film('x')])).toBe('x');
  // Filed the other way round is the same plane.
  expect(partnerSeries(of, [ct('turned', { normal: [0, 0, -1] })])).toBe('turned');
});
