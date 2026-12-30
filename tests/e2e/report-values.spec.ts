import { test, expect, type Page } from '@playwright/test';

/** Every value and line of a report made elsewhere can be read, and lies on its own image. */
const seg = process.env.LENIEWER_SEG_STUDY;
type Item = { name: string; value: number; unit?: string; points?: number[]; slice?: number; type?: string; space?: boolean };

async function open(page: Page, groups: { uid: string; top?: { points: number[]; slice: number; name?: string; type?: string }[]; items: Item[] }[]) {
  await page.goto(`/reading?StudyInstanceUIDs=${seg}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  await page.evaluate(({ uid, groups }) => {
    const { displaySetService } = (window as any).services;
    const ct = displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'CT' && d.StudyInstanceUID === uid).instances;
    const code = (CodeValue: string, CodeMeaning = CodeValue, CodingSchemeDesignator = 'DCM') => ({ CodeValue, CodingSchemeDesignator, CodeMeaning });
    const who = Object.fromEntries(['PatientID', 'PatientName', 'PatientBirthDate', 'PatientSex', 'StudyInstanceUID', 'StudyDate', 'StudyTime'].map(k => [k, ct[0][k]]));
    const ContentSequence = groups.map((g: any) => ({
      ValueType: 'CONTAINER', ConceptNameCodeSequence: code('125007'),
      ContentSequence: [
        { ValueType: 'TEXT', ConceptNameCodeSequence: code('112039'), TextValue: '' },
        { ValueType: 'UIDREF', ConceptNameCodeSequence: code('112040'), UID: g.uid },
        ...(g.top ?? []).map((t: any) => ({
          ValueType: 'SCOORD', ConceptNameCodeSequence: code(t.name ?? '111030'), GraphicType: t.type ?? 'POLYLINE', GraphicData: t.points,
          ContentSequence: { ValueType: 'IMAGE', ReferencedSOPSequence: { ReferencedSOPClassUID: ct[0].SOPClassUID, ReferencedSOPInstanceUID: ct[t.slice].SOPInstanceUID } },
        })),
        ...g.items.map((m: any) => ({
          ValueType: 'NUM', ConceptNameCodeSequence: code(`x${m.name}`, m.name, 'SCT'),
          MeasuredValueSequence: { NumericValue: m.value, MeasurementUnitsCodeSequence: code(m.unit ?? 'mm', '', 'UCUM') },
          ...(m.points ? { ContentSequence: { ValueType: m.space ? 'SCOORD3D' : 'SCOORD', ReferencedFrameOfReferenceUID: m.space ? ct[0].FrameOfReferenceUID : undefined, GraphicType: m.type ?? 'POLYLINE', GraphicData: m.points, ContentSequence: { ValueType: 'IMAGE', ReferencedSOPSequence: { ReferencedSOPClassUID: ct[0].SOPClassUID, ReferencedSOPInstanceUID: ct[m.slice ?? 5].SOPInstanceUID } } } } : {}),
        })),
      ],
    }));
    displaySetService.makeDisplaySets([{
      ...who, SeriesInstanceUID: '1.2.3.4.5.1', SOPInstanceUID: '1.2.3.4.5.1.1', SOPClassUID: groups.some((g: any) => g.items.some((m: any) => m.space)) ? '1.2.840.10008.5.1.4.1.1.88.34' : '1.2.840.10008.5.1.4.1.1.88.33', Modality: 'SR', SeriesNumber: 91, InstanceNumber: 1, SeriesDescription: 'Foreign 1',
      ConceptNameCodeSequence: code('126000'), ContentSequence: [{ ValueType: 'CONTAINER', ConceptNameCodeSequence: code('126010'), ContentSequence }],
    }], { madeInClient: true });
  }, { uid: seg, groups });
  await page.locator('.lw-film').filter({ hasText: 'SR Foreign 1' }).dblclick();
  await page.waitForTimeout(1500);
  return page.locator('[data-cy=viewport-pane]').first();
}
const outline = [30, 30, 60, 30, 60, 60, 30, 60, 30, 30];
const boxes = (page: Page) => page.locator('[data-cy=viewport-pane] svg text').evaluateAll(all => all.map(t => { const { left, right, top, bottom } = t.getBoundingClientRect(); return { left, right, top, bottom }; }));

for (const [what, uid] of [['one tracking UID', '1.5'], ['a tracking UID each', '1.6']])
  test(`safety: the area and the long axis of a lesion, ${what}, do not cover each other's value`, async ({ page }) => {
    test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
    const pane = await open(page, [
      { uid: '1.5', items: [{ name: 'Area', value: 500, unit: 'mm2', points: outline }] },
      { uid, items: [{ name: 'Long axis', value: 42, points: [30, 30, 60, 60] }] },
    ]);
    await expect(pane).toContainText('500 mm2');
    await expect(pane).toContainText('42 mm');
    const [a, b] = await boxes(page);
    if (b) expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, 'the labels lie apart').toBe(true);
  });

test('safety: a line measured on another image is not drawn on this one', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, [{ uid: '1.5', items: [{ name: 'Long axis', value: 31, points: [30, 50, 70, 50], slice: 5 }, { name: 'Short axis', value: 15, points: [50, 40, 50, 60], slice: 9 }] }]);
  const upright = await page.locator('[data-cy=viewport-pane] svg line').evaluateAll(all => all.filter(l => Math.abs(+l.getAttribute('x1')! - +l.getAttribute('x2')!) < 1).length);
  expect(upright, 'the short axis, of image 10, on image 6').toBe(0);
});

test('a value of nought, and a sixth value, are shown', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const pane = await open(page, [{ uid: '1.5', items: [0, 11, 22, 33, 44, 55].map(value => ({ name: `V${value}`, value, unit: 'HU', points: outline })) }]);
  await expect.soft(pane).toContainText('V0: 0 HU', { timeout: 3000 });
  await expect.soft(pane).toContainText('V55: 55 HU', { timeout: 3000 });
});

const text = (page: Page) => page.locator('[data-cy=viewport-pane] svg text').evaluateAll(all => all.map(t => [...t.children].map(c => c.textContent).join('; ')));
const list = (page: Page) => page.locator('[data-cy=lw-report-values] li');

test('the list above the image names every measurement, and goes to its image', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, [
    { uid: '1.5', items: [{ name: 'Long axis', value: 31, points: [30, 50, 70, 50], slice: 5 }, { name: 'Short axis', value: 15, points: [50, 40, 50, 60], slice: 9 }] },
    { uid: '1.6', items: [{ name: 'Volume', value: 999, unit: 'mm3' }] },
  ]);
  await expect(list(page)).toHaveText(['1. Long axis: 31 mm Image 6', '2. Short axis: 15 mm Image 10', '3. Volume: 999 mm3 No place given']);
  expect(await text(page)).toEqual(['1. Long axis: 31 mm']);
  await list(page).nth(1).getByRole('button').click();
  await expect(page.locator('[data-cy=viewport-pane] [data-part=n]').first()).toHaveText(/^10 \//);
  await expect.poll(() => text(page)).toEqual(['2. Short axis: 15 mm']);
});

test('several outlines close together: no label covers another, also after zooming', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, [0, 1, 2, 3, 4, 5].map(n => ({ uid: '1.5', items: [{ name: `Line ${n}`, value: 10 + n, points: [30, 48 + n, 60, 48 + n] }] })));
  for (const zoom of [1, 2.5, 0.5]) {
    await page.evaluate(z => {
      const v = (window as any).cornerstone.getEnabledElements()[0].viewport;
      v.setZoom(z);
      v.render();
    }, zoom);
    await page.waitForTimeout(700);
    const all = await boxes(page);
    expect(all).toHaveLength(6);
    all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `labels apart at zoom ${zoom}`).toBe(true)));
  }
});

test('an ellipse at an angle is drawn with its value', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, [{ uid: '1.5', items: [{ name: 'Area', value: 700, unit: 'mm2', type: 'ELLIPSE', points: [30, 30, 60, 60, 50, 40, 40, 50] }] }]);
  await expect.poll(() => text(page)).toEqual(['Area: 700 mm2']);
  const across = await page.locator('[data-cy=viewport-pane] svg polyline, [data-cy=viewport-pane] svg path').evaluateAll(all => Math.max(...all.map(l => l.getBoundingClientRect().width)));
  expect(across).toBeGreaterThan(80);
});

test('a report whose only value has no place still shows it', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const pane = await open(page, [{ uid: '1.6', items: [{ name: 'Volume', value: 999, unit: 'mm3' }] }]);
  await expect(list(page)).toHaveText(['1. Volume: 999 mm3 No place given']);
  await expect(pane.locator('[data-cy=lw-item-message]')).toContainText('not tied to a place on an image');
});

test("safety: a value with its own line is not put on the image of the group's outline", async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, [{ uid: '1.5', top: [{ points: [50, 50], slice: 5, name: 'TextPosition', type: 'POINT' }, { points: outline, slice: 5 }], items: [{ name: 'Area', value: 500, unit: 'mm2' }, { name: 'Long axis', value: 0.0042, points: [30, 50, 70, 50], slice: 9 }] }]);
  await expect(list(page)).toHaveText(['1. Area: 500 mm2 Image 6', '2. Long axis: 0.0042 mm Image 10']);
  expect(await text(page)).toEqual(['1. Area: 500 mm2']);
  const drawn = await page.locator('[data-cy=viewport-pane] svg polyline, [data-cy=viewport-pane] svg path').evaluateAll(all => Math.max(0, ...all.map(l => l.getBoundingClientRect().height)));
  expect(drawn, 'the outline, not an arrow at the text position').toBeGreaterThan(80);
  await list(page).nth(1).getByRole('button').click();
  await expect.poll(() => text(page)).toEqual(['2. Long axis: 0.0042 mm']);
});

test('more labels than fit give way to their numbers, never over each other', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, Array.from({ length: 40 }, (_, n) => ({ uid: `1.${n}`, items: [{ name: n ? `Line ${n}` : 'A name that is much longer than the pane is wide, up to its very last word', value: 10 + n, points: [30, 30 + n, 60, 30 + n] }] })));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(1500);
  const all = await boxes(page);
  const { width } = page.viewportSize()!;
  expect(all.length).toBeGreaterThan(10);
  expect(Math.max(...all.filter(b => b.left > -1000).map(b => b.right))).toBeLessThanOrEqual(width);
  const seen = all.filter(b => b.left > -1000);
  seen.forEach((a, i) => seen.slice(i + 1).forEach(b => expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true)));
  await page.screenshot({ path: '/tmp/crowd.png' });
  await expect(list(page)).toHaveCount(40);
});

test('a line that can not be drawn is said, and the others are still drawn', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const bad = { name: 'Bad', value: 7, points: [30, 50], slice: 9, type: 'CIRCLE' };
  await open(page, [{ uid: '1.5', items: [{ name: 'Long axis', value: 21, points: [30, 50, 70, 50] }, bad] }]);
  await expect(list(page)).toHaveText(['1. Long axis: 21 mm Image 6', '2. Bad: 7 mm Image 10 of CT Axial 2.5mm, its line can’t be drawn']);
  expect(await text(page)).toEqual(['1. Long axis: 21 mm']);
  const pane = await open(page, [{ uid: '1.5', items: [bad] }]);
  await expect(pane.locator('[data-cy=lw-item-message]')).toContainText('Its lines could not be drawn');
  await expect(list(page)).toHaveText(['1. Bad: 7 mm Image 10 of CT Axial 2.5mm, its line can’t be drawn']);
});

test('a label keeps off the image number', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, [{ uid: '1.5', items: [{ name: 'Length', value: 21, points: [60, 60, 400, 400] }] }]);
  const [label] = await boxes(page);
  for (const part of await page.locator('[data-cy=viewport-pane] .viewport-overlay [data-part]').all()) {
    const b = await part.boundingBox();
    if (b?.width) expect(label.right <= b.x || b.x + b.width <= label.left || label.bottom <= b.y || b.y + b.height <= label.top, await part.innerText()).toBe(true);
  }
});

test('the label "Not cleared for diagnostic use" stands whole on the worklist of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const label = page.locator('.lw-wl-reg');
  await expect(label).toBeVisible();
  const { x, y, width, height } = (await label.boundingBox())!;
  expect(height).toBeLessThan(26);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(x + width).toBeLessThanOrEqual(390);
  expect(y + height).toBeLessThanOrEqual(844);
});

test('safety: an outline in space hides no other line, of its own report or the next', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const good = { name: 'Good', value: 11, points: [30, 50, 70, 50] };
  await open(page, [{ uid: '1.5', items: [good, { name: 'Space', value: 9, type: 'POLYGON', space: true, points: [0, 0, 0, 9, 0, 0, 9, 9, 0, 0, 0, 0] }] }]);
  await expect(list(page)).toHaveText(['1. Good: 11 mm Image 6', '2. Space: 9 mm Its line is given in space and is not drawn']);
  await expect.poll(() => text(page)).toEqual(['1. Good: 11 mm']);
  // The same report again, over the plain images.
  await page.locator('.lw-film').filter({ hasText: 'CT Axial' }).first().dblclick();
  await page.waitForTimeout(800);
  await page.locator('.lw-film').filter({ hasText: 'SR Foreign 1' }).dblclick();
  await expect.poll(() => text(page)).toEqual(['1. Good: 11 mm']);
});

test('a report the engine refuses keeps its values, also when it is opened anew', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await open(page, [{ uid: '1.5', items: [{ name: 'Good', value: 11, points: [30, 50, 70, 50] }] }]);
  const read = await page.evaluate(async () => {
    const { services, extensionManager } = window as any;
    const { displaySetService } = services;
    extensionManager.getDataSources()[0].retrieve.bulkDataURI = async () => [30, 50];
    const first = displaySetService.getActiveDisplaySets().find((d: any) => d.SeriesDescription === 'Foreign 1' && d.Modality === 'SR');
    const stored = JSON.parse(JSON.stringify(first.instance));
    Object.assign(stored, { SeriesInstanceUID: '1.2.3.4.5.2', SOPInstanceUID: '1.2.3.4.5.2.1', SeriesDescription: 'Refused' });
    Object.assign(stored.ContentSequence[0].ContentSequence[0].ContentSequence[2].ContentSequence, { GraphicType: 'CIRCLE', GraphicData: { BulkDataURI: 'x' } });
    const seen: any[] = [];
    for (let n = 0; n < 2; n++) {
      displaySetService.makeDisplaySets([stored], { madeInClient: true });
      const ds = displaySetService.getActiveDisplaySets().filter((d: any) => d.SeriesDescription === 'Refused' && d.Modality === 'SR').pop();
      for (let again = 0; again < 2; again++) seen.push([await ds.load().then(() => 'read', () => 'refused'), ds.measurements?.map((m: any) => m.labels[0].value).join()]);
      displaySetService.deleteDisplaySet(ds.displaySetInstanceUID);
    }
    return seen;
  });
  expect(read).toEqual(Array(4).fill(['refused', '11 mm']));
});
