import { expect, test } from '@playwright/test';
import { chooseTargets, mergeLines } from '../../extensions/leniewer-core/src/findings/values';
import { leftOutText, notIn, statusOf } from '../../extensions/leniewer-core/src/report/status';

const saved = { studyInstanceUid: '1', findings: 'Text', impression: '', updatedAt: 1, savedSrUid: 's', savedText: 'Text\u0000', savedFinal: true };
const none = { lines: [], images: [] };

test('a report is saved only while its text, findings and key images are those that were stored', () => {
  const stored = { lines: ['Length: 5 mm'], images: ['a#'], here: true };
  const now = { lines: ['Length: 5 mm'], images: ['a#'] };
  expect(statusOf({ ...saved, savedSrUid: undefined, findings: ' ' }, now)).toBe('empty');
  expect(statusOf({ ...saved, savedSrUid: undefined }, now)).toBe('draft');
  expect(statusOf(saved, now, stored)).toBe('final');
  expect(statusOf({ ...saved, savedFinal: false }, now, stored)).toBe('saved');
  expect(statusOf({ ...saved, findings: 'Text.' }, now, stored)).toBe('changed');
  expect(statusOf(saved, { ...now, lines: ['Length: 6 mm'] }, stored)).toBe('changed');
  expect(statusOf(saved, { ...now, lines: [...now.lines, ...now.lines] }, stored), 'a second one with the same words').toBe('changed');
  expect(statusOf(saved, { ...now, images: ['a#', 'b#'] }, stored)).toBe('changed');
});

test('a finding that is missing is a change only in the opening that saved it', () => {
  const stored = { lines: ['Length: 5 mm'], images: ['a#'] };
  expect(statusOf(saved, { lines: [], images: ['a#'] }, { ...stored, here: true })).toBe('changed');
  expect(statusOf(saved, { lines: [], images: ['a#'] }, { ...stored, here: false })).toBe('final');
  expect(statusOf(saved, { lines: ['Angle: 3 °'], images: ['a#'] }, { ...stored, here: false })).toBe('changed');
  // What the report holds is not read yet: a finding drawn now is still new.
  expect(statusOf(saved, none)).toBe('final');
  expect(statusOf(saved, { lines: ['Angle: 3 °'], images: [] })).toBe('changed');
});

test('key images saved from this workstation are compared both ways, those read from the archive one way', () => {
  const stored = { lines: [], images: ['a#'], here: false };
  expect(statusOf({ ...saved, savedImages: ['a#'] }, none, stored)).toBe('changed');
  expect(statusOf(saved, { ...none, written: ['b#'] }, { ...stored, here: true }), 'one the stored report could not name').toBe('changed');
  expect(statusOf(saved, none, stored), 'they come with the key images, not with the report').toBe('final');
});

test('entries that are not in the other list, each counted once', () => {
  expect(notIn(['a', 'a', 'b'], ['a', 'c'])).toEqual(['a', 'b']);
});

test('what is left out is counted by its reason', () => {
  const prior = { what: 'finding', reason: 'otherStudy', relation: 'prior', studyDate: '20260312' } as const;
  const hidden = { what: 'finding', reason: 'hidden', relation: 'current' } as const;
  expect(leftOutText([prior, hidden, prior], () => '12 Mar 2026')).toBe('2 on the prior of 12 Mar 2026, 1 hidden');
  const key = { what: 'keyImage', reason: 'noDetails' } as const;
  expect(leftOutText([key, key], d => d)).toBe('2 key images without image details');
  expect(leftOutText([{ ...prior, relation: 'unknown', studyDate: '' }], d => d)).toBe('1 on another study');
  expect(leftOutText([], d => d)).toBe('');
});

test('values are those of the image drawn on, then one set for each other modality', () => {
  const [ct, ctVolume, otherCt, pet] = [
    { id: 'imageId:x', series: '1', modality: 'CT' },
    { id: 'volumeId:1', series: '1', modality: 'CT' },
    { id: 'volumeId:2', series: '2', modality: 'CT' },
    { id: 'volumeId:3', series: '3', modality: 'PT' },
  ];
  const drawnOn = { imageId: 'x', series: '1' };
  expect(chooseTargets([pet, otherCt, ctVolume, ct], drawnOn)).toEqual([ct.id, pet.id]);
  expect(chooseTargets([pet, otherCt, ctVolume], drawnOn)).toEqual([ctVolume.id, pet.id]);
  expect(chooseTargets([{ id: 'volumeId:gone' }], {})).toEqual(['volumeId:gone']);
  expect(chooseTargets([], drawnOn)).toEqual([]);
  expect(mergeLines([['Area: 5 mm²', 'Mean: 40 HU'], undefined, ['Area: 5 mm²', 'Mean: 3 SUV']])).toEqual(['Area: 5 mm²', 'Mean: 40 HU', 'Mean: 3 SUV']);
});
