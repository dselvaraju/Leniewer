import { expect, test } from '@playwright/test';
import { airSide, textPlace, zoomPercent } from '../../extensions/leniewer-core/src/overlays/paneMath';
import { withoutTakenKeys } from '../../extensions/leniewer-core/src/toolbar/keys';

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
