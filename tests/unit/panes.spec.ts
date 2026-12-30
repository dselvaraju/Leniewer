import { expect, test } from '@playwright/test';
import { airSide, sideNeed, textPlace, zoomPercent } from '../../extensions/leniewer-core/src/overlays/paneMath';
import { sharedKeys, withoutTakenKeys } from '../../extensions/leniewer-core/src/toolbar/keys';

test('air side: across from the chest wall, also when turned', () => {
  expect(airSide([600, 200], [100, 200])).toBe('left');
  expect(airSide([0, 200], [500, 210])).toBe('right');
  expect(airSide([300, 700], [310, 0])).toBe('top');
  expect(airSide([300, 0], [310, 700])).toBe('bottom');
});

test('X-ray text: beside the image from 160 px, else a line above and below', () => {
  // 1000 x 700, a square image: 700 wide, 150 px free on each side.
  expect(textPlace({ width: 1000, height: 700 }, { width: 100, height: 100 })).toMatchObject({ place: 'lines', scale: 644 / 700 });
  expect(textPlace({ width: 1020, height: 700 }, { width: 100, height: 100 })).toEqual({ place: 'sides', free: 160, scale: 1 });
  // Wide image that leaves room above and below already: full width.
  expect(textPlace({ width: 700, height: 700 }, { width: 200, height: 100 })).toMatchObject({ place: 'lines', scale: 1 });
  // Two lines of text on each side need more room.
  expect(textPlace({ width: 400, height: 300 }, { width: 100, height: 100 }, 80).scale).toBeCloseTo(220 / 300);
});

test('zoom: 100% is one screen pixel for one image pixel', () => {
  // 512 pixels of 0.5 mm over 696 px: parallel scale is half the height in mm.
  expect(zoomPercent(696, 128, 0.5)).toBe(136);
  expect(zoomPercent(512, 128, 0.5)).toBe(100);
  expect(zoomPercent(0, 0, 0.5)).toBeUndefined();
});

test('a new key does not take one the reader already uses', () => {
  const ours = [{ commandName: 'a', keys: 't' }, { commandName: 'b', keys: 'k' }];
  expect(withoutTakenKeys(ours, { x: 'T', y: ['ctrl', 'k'] })).toEqual([{ commandName: 'a', keys: '' }, { commandName: 'b', keys: 'k' }]);
});

test('what is kept for our own commands does not take their usual keys', () => {
  const ours = [{ commandName: 'a', keys: 't' }, { commandName: 'b', keys: 'k' }];
  // The reader swapped nothing with the engine: only the two of ours have been saved.
  expect(withoutTakenKeys(ours, { ownA: 'k', ownB: 't' }, ['ownA', 'ownB'])).toEqual(ours);
  expect(withoutTakenKeys(ours, { ownA: 'g', engine: 'k' }, ['ownA', 'ownB'])).toEqual([ours[0], { commandName: 'b', keys: '' }]);
});

test('shortcuts that share a key are named to each other', () => {
  const defs = { a: { label: 'Zoom', keys: ['z'] }, b: { label: 'Cine', keys: 'Z' }, c: { label: 'Undo', keys: 'ctrl+z' }, d: { label: 'None', keys: '' }, e: { label: 'Off' } };
  expect(sharedKeys(defs)).toEqual({ a: ['Cine'], b: ['Zoom'] });
  expect(sharedKeys({ c: defs.c, d: defs.d, e: defs.e })).toEqual({});
});

test('X-ray: beside the image only when a tag that cannot break has room', () => {
  expect(sideNeed([])).toBe(160);
  expect(sideNeed([90])).toBe(160);
  expect(sideNeed([171.2, 90])).toBe(190);
  // 170 px free: enough for text that breaks, not for that tag.
  expect(textPlace({ width: 1040, height: 700 }, { width: 100, height: 100 }, 56, sideNeed([])).place).toBe('sides');
  expect(textPlace({ width: 1040, height: 700 }, { width: 100, height: 100 }, 56, sideNeed([171.2])).place).toBe('lines');
});
