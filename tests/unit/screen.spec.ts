import { expect, test } from '@playwright/test';
import { ageAndSex, ageAt, ageText } from '../../extensions/leniewer-core/src/layout/age';
import { imagePosition } from '../../extensions/leniewer-core/src/layout/imagePosition';
import { fromOldLayout, STRIP, stripWidth } from '../../extensions/leniewer-core/src/layout/screenMath';

test('age: as sent, years without the zero, other units kept', () => {
  expect(['043Y', '006M', '012W', '003D', '', 'old'].map(ageText)).toEqual(['43 Y', '6 M', '12 W', '3 D', '', '']);
});

test('age: worked out on the day of the study', () => {
  expect(ageAt('19680314', '20260313')).toBe('57 Y');
  expect(ageAt('19680314', '20260314')).toBe('58 Y');
  expect(ageAt('', '20260314')).toBe('');
});

test('age is named when there is no birth date above it', () => {
  expect(ageAndSex('58 Y', 'F', true)).toBe('58 Y, female');
  expect(ageAndSex('43 Y', 'M', false)).toBe('Age 43 Y, male');
  expect(ageAndSex('', 'O', true)).toBe('other');
});

test('the earlier arrangement is taken over once', () => {
  expect(fromOldLayout({ trayW: 248, trayCompact: false, inspectorW: 320, inspectorOpen: null })).toEqual({});
  expect(fromOldLayout({ trayW: 300, trayCompact: true })).toEqual({ strip: 'narrow' });
  expect(fromOldLayout({ trayW: 210, inspectorW: 400, inspectorOpen: true })).toEqual({ strip: 'wide', stripW: 232, cardW: 400, card: true });
  expect(fromOldLayout('x')).toEqual({});
});

test('the strip follows the window until the reader chooses', () => {
  const s = { strip: null, stripW: STRIP.wide, card: false, cardW: null, cardTab: '' };
  expect([1024, 1599, 1600].map(w => stripWidth(s, w))).toEqual([168, 168, 264]);
  expect(stripWidth({ ...s, strip: 'narrow' }, 2560)).toBe(168);
  expect(stripWidth({ ...s, strip: 'wide' }, 1024)).toBe(264);
});

test('the number of an image in its series counts frames', () => {
  const list = [{ SOPInstanceUID: 'a' }, { SOPInstanceUID: 'b', NumberOfFrames: '10' }, { SOPInstanceUID: 'c' }];
  expect(imagePosition(list, 'a')).toBe(1);
  expect(imagePosition(list, 'b', 4)).toBe(5);
  expect(imagePosition(list, 'c')).toBe(12);
  expect(imagePosition(list, 'x')).toBeUndefined();
});
