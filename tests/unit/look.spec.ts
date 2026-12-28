import { expect, test } from '@playwright/test';
import { ANNOTATION, ON_IMAGE, PALETTES, Palette, PLANE_COLOURS, themeFrom, TIDE_WORKLIST } from '../../extensions/leniewer-core/src/ui/tokens';

/** WCAG 2.2 relative luminance and contrast. */
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const lum = (c: number[]) =>
  c.map(v => v / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const mix = (over: string, under: string, part: number) => rgb(over).map((v, i) => v * part + rgb(under)[i] * (1 - part));

test('contrast is measured as WCAG does', () => {
  expect(contrast(rgb('#000000'), rgb('#FFFFFF'))).toBeCloseTo(21, 5);
  expect(contrast(rgb('#777777'), rgb('#FFFFFF'))).toBeCloseTo(4.48, 2);
});

const looks: [string, Palette][] = [['Tide', PALETTES.tide], ['Tide worklist', TIDE_WORKLIST], ['Studio', PALETTES.studio]];
for (const [name, p] of looks) {
  test(`${name}: text 4.5 and controls 3 on every surface, and on the tint`, () => {
    const surfaces = [rgb(p.surface1), rgb(p.surface2), rgb(p.surface3), mix(p.accent, p.surface2, 0.14)];
    for (const s of surfaces) {
      for (const text of [p.textHigh, p.textMid]) expect(contrast(rgb(text), s)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(rgb(p.control), s)).toBeGreaterThanOrEqual(3);
      expect(contrast(rgb(p.accent), s)).toBeGreaterThanOrEqual(3);
    }
    for (const s of surfaces.slice(0, 2)) {
      for (const text of [p.prior, p.warning, p.critical, p.ok]) expect(contrast(rgb(text), s)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(rgb(p.accentInk), rgb(p.accent))).toBeGreaterThanOrEqual(4.5);
  });
}

test('on images: words, marks and the rail can be told from black', () => {
  const black = rgb('#000000');
  for (const c of [ON_IMAGE.text, ON_IMAGE.textMid, ON_IMAGE.prior, ON_IMAGE.warning, ...Object.values(ON_IMAGE.accent)]) {
    expect(contrast(rgb(c), rgb(ON_IMAGE.tagGround))).toBeGreaterThanOrEqual(4.5);
  }
  for (const c of [ON_IMAGE.finding, ON_IMAGE.keyImage, ON_IMAGE.railTrack, ANNOTATION.measurement, ANNOTATION.selected, ...Object.values(PLANE_COLOURS)]) {
    expect(contrast(rgb(c), black)).toBeGreaterThanOrEqual(3);
  }
  expect(contrast(rgb(ON_IMAGE.railLoaded), rgb(ON_IMAGE.railTrack))).toBeGreaterThanOrEqual(3);
});

test('what was saved before the two looks still means something', () => {
  expect(['reading', 'clinic', 'daylight', 'tide', 'studio', 'x', null].map(themeFrom)).toEqual(['tide', 'tide', 'studio', 'tide', 'studio', undefined, undefined]);
});
