import { expect, test } from '@playwright/test';
import { boxAround, CENTRE, placeAt, placeForKey, placeOffset, RING, ringFits } from '../../extensions/leniewer-core/src/contextMenu/ringMath';
import { CHOICES, choose, COMPARE, ringChoices, USUAL, whyDimmed } from '../../extensions/leniewer-core/src/contextMenu/ringChoices';
import { DOCK_GROUPS } from '../../extensions/leniewer-core/src/toolbar/toolbarButtons';

test('ring: six places clockwise from the top, 80 px out, none over another', () => {
  const at = [0, 1, 2, 3, 4, 5].map(placeOffset);
  expect(at).toEqual([{ x: 0, y: -80 }, { x: 69, y: -40 }, { x: 69, y: 40 }, { x: 0, y: 80 }, { x: -69, y: 40 }, { x: -69, y: -40 }]);
  at.forEach((p, i) => expect(placeAt(p.x, p.y)).toBe(i));
  at.forEach((p, i) => at.slice(i + 1).forEach(q => expect(Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y))).toBeGreaterThanOrEqual(RING.place)));
});

test('ring: a place owns its whole sixth, the middle is All tools, outside is nothing', () => {
  expect(placeAt(0, 0)).toBe(CENTRE);
  expect(placeAt(0, -32)).toBe(CENTRE);
  expect(placeAt(0, -33)).toBe(0);
  expect(placeAt(0, -116)).toBe(0);
  expect(placeAt(0, -117)).toBe(null);
  const polar = (deg: number) => placeAt(100 * Math.sin((deg * Math.PI) / 180), -100 * Math.cos((deg * Math.PI) / 180));
  expect([-29, 29, 31, 89, 91, 149, 151, 180, 209, 211, 269, 271, 329, 331].map(polar)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 0]);
});

test('ring: centred on the point, moved in from an edge, 8 px clear of it', () => {
  const area = { left: 100, top: 0, width: 800, height: 600 };
  expect(boxAround(area, 500, 300, 232, 232)).toEqual({ left: 384, top: 184 });
  expect(boxAround(area, 101, 1, 232, 232)).toEqual({ left: 108, top: 8 });
  expect(boxAround(area, 899, 599, 232, 232)).toEqual({ left: 660, top: 360 });
  expect(ringFits({ ...area, height: 248 })).toBe(true);
  expect(ringFits({ ...area, width: 247 })).toBe(false);
});

test('ring: arrow keys go round, the middle after the sixth', () => {
  expect(placeForKey('ArrowRight', null)).toBe(0);
  expect(placeForKey('ArrowDown', 5)).toBe(CENTRE);
  expect(placeForKey('ArrowRight', CENTRE)).toBe(0);
  expect(placeForKey('ArrowLeft', 0)).toBe(CENTRE);
  expect(placeForKey('ArrowUp', CENTRE)).toBe(5);
  expect([placeForKey('Home', 3), placeForKey('End', 3), placeForKey('x', 3)]).toEqual([0, CENTRE, undefined]);
});

test('ring: the six as chosen; unknown and double names fall back, always six different ones', () => {
  expect(ringChoices()).toEqual(USUAL);
  expect(ringChoices('Length')).toEqual(USUAL);
  expect(ringChoices(['gone', 'Pan', 'Zoom'])).toEqual(['Length', 'Pan', 'Zoom', ...USUAL.slice(3)]);
  for (const saved of [['Zoom', 'gone', 'gone', 'gone', 'gone', 'gone'], ['Pan', 'Pan', 'Pan'], ['leniewer.undo', null, 3, 'Length']]) {
    const six = ringChoices(saved);
    expect(new Set(six).size).toBe(6);
    expect(six.every(id => CHOICES.some(c => c.value === id))).toBe(true);
    expect(six[0]).toBe(saved[0]);
  }
  expect(choose(USUAL, 0, 'Zoom')).toEqual(['Zoom', 'WindowLevel', 'Length', ...USUAL.slice(3)]);
  expect(choose(USUAL, 0, 'Pan')).toEqual(['Pan', ...USUAL.slice(1)]);
});

test('ring: every tool of the dock and Compare can be chosen, each by a name of its own', () => {
  expect(CHOICES.map(c => c.value).sort()).toEqual([...DOCK_GROUPS.flatMap(g => g.tools), COMPARE].sort());
  expect(new Set(CHOICES.map(c => c.label)).size).toBe(CHOICES.length);
  for (const c of CHOICES) expect(c.label).not.toMatch(/\.|[a-z][A-Z]/);
});

test('ring: why a place is dimmed', () => {
  const image = { empty: false, nonImage: false, plane: false, canUndo: true, canRedo: true };
  expect(whyDimmed('Length', image)).toBeUndefined();
  expect(whyDimmed('Length', image, 'its own')).toBe('its own');
  expect(whyDimmed('Length', { ...image, empty: true })).toBe('Open an image first');
  expect(whyDimmed(COMPARE, { ...image, empty: true, nonImage: true })).toBeUndefined();
  expect(whyDimmed(COMPARE, image, 'No prior found')).toBe('No prior found');
  expect(whyDimmed('Zoom', { ...image, nonImage: true }, 'Works on images only')).toBe('Works on images only');
  expect(whyDimmed('leniewer.keyImage', { ...image, plane: true })).toBe('Works on original images, not on planes');
  expect(whyDimmed('leniewer.undo', { ...image, canUndo: false })).toBe('Nothing to undo');
});
