import { expect, Page, test } from '@playwright/test';
import { openCard, pick } from './dock';

/** What is drawn in a pane belongs to the series it names, also when images come late. */
const petct = process.env.LENIEWER_PETCT_STUDY;
const others = { 'the same study': '', 'the prior': process.env.LENIEWER_PETCT_PRIOR_STUDY, 'another patient': process.env.LENIEWER_CURRENT_STUDY };
test.skip(!petct || !others['the prior'] || !others['another patient'], 'Set LENIEWER_PETCT_STUDY, _PETCT_PRIOR_STUDY and _CURRENT_STUDY');

/** The first pane as it is drawn, not as the engine says. */
const drawn = (page: Page) => page.evaluate(() => {
  const e = (window as any).cornerstone.getEnabledElements()[0].viewport;
  const { width, height } = e.canvas;
  const data = e.canvas.getContext('2d').getImageData(0, 0, width, height).data;
  const grid: number[] = [];
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) grid.push(data[4 * (Math.floor(((y + 0.5) * height) / 24) * width + Math.floor(((x + 0.5) * width) / 24))]);
  return grid;
});
const farApart = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const go = (page: Page, i: number) => page.evaluate(n => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(n), i);
const window_ = (page: Page) => page.locator('[data-cy=viewport-pane] [data-part=wl]').first();
const number = (page: Page) => page.locator('[data-cy=viewport-pane] [data-part=n]').first();
const modality = (page: Page) => page.evaluate(() => {
  const { viewportGridService: g, displaySetService: d } = (window as any).services;
  return d.getDisplaySetByUID(g.getDisplaySetsUIDsForViewport(g.getActiveViewportId())[0]).Modality;
});
const other = (page: Page) => page.locator('.lw-film:not([data-shown=true])').first();

async function onePane(page: Page) {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  if ((await modality(page)) !== 'CT') await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('CT');
  await page.waitForTimeout(1500);
}

/** The PET is in memory, the CT is not and comes late. */
async function slowCt(page: Page) {
  await page.evaluate(() => {
    const { cache } = (window as any).cornerstone;
    const { displaySetService } = (window as any).services;
    const ct = displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'CT');
    ct.instances.forEach((i: any) => cache.getImageLoadObject(i.imageId) && cache.removeImageLoadObject(i.imageId, { force: true }));
  });
  await page.route(/\/frames\//, async r => {
    await new Promise(f => setTimeout(f, 2500));
    await r.continue();
  });
}

test('safety: a late image of the series before is not drawn over a key image', async ({ page }) => {
  await onePane(page);
  const flag = async (i: number) => {
    await go(page, i);
    await page.waitForTimeout(500);
    await page.locator('.lw-panes').focus();
    await page.keyboard.press('k');
    await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toBeVisible();
  };
  await flag(10);
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('PT');
  await page.waitForTimeout(1500);
  await flag(40);
  const pet = await drawn(page);
  const suv = await window_(page).innerText();
  await openCard(page, 'keyImages');
  await page.waitForTimeout(500);
  const petBeside = await drawn(page);
  await slowCt(page);
  const entry = page.locator('[data-cy=leniewer-key-image-entry]');
  await entry.nth(0).click();
  await page.waitForTimeout(500);
  await entry.nth(1).click();
  await page.waitForTimeout(6000);
  expect(await modality(page)).toBe('PT');
  await expect(number(page)).toHaveText(/^41 \//);
  await expect(window_(page)).toHaveText(suv);
  expect(farApart(await drawn(page), petBeside), 'the PET image flagged is the one drawn').toBeLessThan(8);
  expect(pet.some(v => v > 0)).toBe(true);
});

test('safety: a series opened before does not leave its picture, window or zoom on the next', async ({ page }) => {
  await onePane(page);
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('PT');
  await page.waitForTimeout(1500);
  const pet = await drawn(page);
  const suv = await window_(page).innerText();
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('CT');
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const v = (window as any).cornerstone.getEnabledElements()[0].viewport;
    v.setProperties({ voiRange: { lower: -560, upper: 239 } });
    v.setZoom(2.5);
    v.render();
  });
  await page.waitForTimeout(500);
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('PT');
  await page.waitForTimeout(1500);
  await slowCt(page);
  await other(page).dblclick();
  await page.waitForTimeout(600);
  await other(page).dblclick();
  await page.waitForTimeout(5000);
  expect(await modality(page)).toBe('PT');
  await expect(window_(page)).toHaveText(suv);
  expect(farApart(await drawn(page), pet), 'the PET is drawn as before').toBeLessThan(8);
});

test('safety: the image number is that of the image drawn after fusion and MIP', async ({ page }) => {
  await onePane(page);
  await go(page, 60);
  await expect(number(page)).toHaveText(/^61 \//);
  const slice = () => page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.getSliceIndex());
  for (const mode of ['leniewer.fusion', 'leniewer.fusion', 'leniewer.mip', 'leniewer.mip']) {
    await pick(page, mode);
    await page.waitForTimeout(2500);
    expect(await slice()).toBe(60);
    await expect(number(page)).toHaveText(/^61 \//);
  }
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('ArrowDown');
  await expect(number(page)).toHaveText(/^62 \//);
});

for (const [whose, study] of Object.entries(others))
  test(`safety: planes that come late are not drawn over a CT of ${whose}`, async ({ page }) => {
    const start = async () => {
      await page.goto(`/reading?StudyInstanceUIDs=${[petct, study].filter(Boolean).join(',')}`);
      await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
      await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
      await page.waitForTimeout(1500);
    };
    await start();
    const films = page.locator('.lw-film');
    const film = async (is: 'PT' | 'CT') => {
      for (let i = 0; i < (await films.count()); i++) {
        await films.nth(i).dblclick();
        await page.waitForTimeout(1200);
        const [m, of] = await page.evaluate(() => {
          const { viewportGridService: g, displaySetService: d } = (window as any).services;
          const set = d.getDisplaySetByUID(g.getDisplaySetsUIDsForViewport(g.getActiveViewportId())[0]);
          return [set.Modality, set.StudyInstanceUID];
        });
        if (m === is && of === (is === 'PT' ? petct : study || petct)) return films.nth(i);
      }
      throw new Error(`No ${is}`);
    };
    const ct = await film('CT');
    const pet = await film('PT');
    /** What the panes draw against what they hold, and the window drawn. */
    const panes = () => page.evaluate(() => (window as any).cornerstone.getEnabledElements().map(({ viewport: v }: any) => {
      const props = v.getRenderer().getViewProps();
      const own = v.getActors()[0]?.actor;
      return { drawsItsOwn: props.length === 1 && props[0] === own, size: own?.getMapper().getInputData().getDimensions().join(), range: own?.getProperty().getRGBTransferFunction(0).getRange().map(Math.round).join() };
    }));
    const open = async () => {
      await pet.dblclick();
      await page.waitForTimeout(1200);
      await pick(page, 'leniewer.mpr');
      await page.waitForTimeout(500);
      await ct.dblclick();
      await page.waitForTimeout(7000);
      return { panes: await panes(), picture: await drawn(page), window: await window_(page).innerText(), who: await page.locator('[data-cy=viewport-pane] [data-part=id]').first().innerText() };
    };
    await page.evaluate(() => {
      const { cache } = (window as any).cornerstone;
      const pt = (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'PT');
      pt.instances.forEach((i: any) => cache.getImageLoadObject(i.imageId) && cache.removeImageLoadObject(i.imageId, { force: true }));
    });
    let slow = 2500;
    await page.route(/\/frames\//, async r => {
      await new Promise(f => setTimeout(f, slow));
      await r.continue();
    });
    const late = await open();
    expect(late.panes.every((p: any) => p.drawsItsOwn), JSON.stringify(late.panes)).toBe(true);
    // The same steps without a wait.
    slow = 0;
    await start();
    const quiet = await open();
    expect(late.panes).toEqual(quiet.panes);
    expect([late.window, late.who]).toEqual([quiet.window, quiet.who]);
    expect(farApart(late.picture, quiet.picture)).toBeLessThan(8);
  });

const seg = process.env.LENIEWER_SEG_STUDY;
for (const kind of ['SEG', 'RTSTRUCT'])
  test(`safety: a ${kind} that comes late does not take its pane back from another patient`, async ({ page }) => {
    test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
    const patient = others['another patient']!;
    await page.goto(`/reading?StudyInstanceUIDs=${seg},${patient}`);
    await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
    await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
    await page.waitForTimeout(1500);
    const series = await page.evaluate(m => (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === m).SeriesInstanceUID, kind);
    let slow = 3000;
    await page.route(u => u.href.includes(series), async r => {
      await new Promise(f => setTimeout(f, slow));
      await r.continue().catch(() => undefined);
    });
    const state = () => page.evaluate(() => {
      const { viewportGridService: g, displaySetService: d, segmentationService: s } = (window as any).services;
      const id = g.getActiveViewportId();
      const given = d.getDisplaySetByUID(g.getDisplaySetsUIDsForViewport(id)[0]);
      const image = (window as any).cornerstone.getEnabledElements()[0]?.viewport.getCurrentImageId?.() ?? '';
      return { given: given.StudyInstanceUID, drawn: /studies\/([^/]+)/.exec(image)?.[1], overlays: s.getSegmentationRepresentations(id).length };
    });
    const films = page.locator('.lw-film');
    const late = films.filter({ hasText: kind === 'SEG' ? 'Ball segmentation' : 'Ball contours' });
    await late.dblclick();
    await page.waitForTimeout(700);
    await films.last().dblclick();
    await expect.poll(state).toEqual({ given: patient, drawn: patient, overlays: 0 });
    await page.waitForTimeout(6000);
    expect(await state()).toEqual({ given: patient, drawn: patient, overlays: 0 });
    // Opened and waited for, it is shown on its own CT.
    slow = 0;
    await late.dblclick();
    await expect.poll(state, { timeout: 15_000 }).toEqual({ given: seg, drawn: seg, overlays: 1 });
  });

/** A report of another make: its measurement is on a CT, but it can't be taken over as a finding. */
async function foreignReport(page: Page, study: string, n = 1, { missing = false, track = `1.2.3.9.${n}`, slice = 5, alsoFirst = '' } = {}) {
  await page.evaluate(({ uid, n, missing, track, slice, alsoFirst }) => {
    const { displaySetService } = (window as any).services;
    const i = displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'CT' && d.StudyInstanceUID === uid).instances[slice];
    const code = (CodeValue: string, CodeMeaning: string, CodingSchemeDesignator = 'DCM') => ({ CodeValue, CodingSchemeDesignator, CodeMeaning });
    const who = Object.fromEntries(['PatientID', 'PatientName', 'PatientBirthDate', 'PatientSex', 'StudyInstanceUID', 'StudyDate', 'StudyTime'].map(k => [k, i[k]]));
    const length = {
      ValueType: 'NUM', ConceptNameCodeSequence: code('410668003', 'Length', 'SCT'),
      MeasuredValueSequence: { NumericValue: 20 + n, MeasurementUnitsCodeSequence: code('mm', 'mm', 'UCUM') },
      ContentSequence: {
        ValueType: 'SCOORD', GraphicType: 'POLYLINE', GraphicData: [40, 40, 60, 40],
        ContentSequence: { ValueType: 'IMAGE', ReferencedSOPSequence: { ReferencedSOPClassUID: i.SOPClassUID, ReferencedSOPInstanceUID: missing ? '1.2.3.4' : i.SOPInstanceUID } },
      },
    };
    const group = (UID: string, value: object) => ({
      ValueType: 'CONTAINER', ConceptNameCodeSequence: code('125007', 'Measurement Group'),
      ContentSequence: [
        { ValueType: 'TEXT', ConceptNameCodeSequence: code('112039', 'Tracking Identifier'), TextValue: `Lesion${n}` },
        { ValueType: 'UIDREF', ConceptNameCodeSequence: code('112040', 'Tracking UID'), UID },
        value,
      ],
    });
    // One more ahead of it: on an image that is not here, or on none.
    const other = JSON.parse(JSON.stringify(length));
    if (alsoFirst === 'missing') other.ContentSequence.ContentSequence.ReferencedSOPSequence.ReferencedSOPInstanceUID = '1.2.3.4';
    if (alsoFirst === 'nowhere') delete other.ContentSequence;
    if (alsoFirst === 'same image') {
      other.MeasuredValueSequence.NumericValue = 77;
      other.ContentSequence.GraphicData = [30, 80, 70, 80];
    }
    if (alsoFirst === 'same lesion') {
      other.MeasuredValueSequence.NumericValue = 77;
      other.ContentSequence.ContentSequence.ReferencedSOPSequence.ReferencedSOPInstanceUID = displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'CT' && d.StudyInstanceUID === uid).instances[9].SOPInstanceUID;
    }
    const groups = [...(alsoFirst ? [group('1.2.3.8', other)] : []), group(track, length)];
    displaySetService.makeDisplaySets([{
      ...who, SeriesInstanceUID: `1.2.3.4.5.${n}`, SOPInstanceUID: `1.2.3.4.5.${n}.1`, SOPClassUID: '1.2.840.10008.5.1.4.1.1.88.33',
      Modality: 'SR', SeriesNumber: 90 + n, InstanceNumber: 1, SeriesDescription: `Foreign ${n}`,
      ConceptNameCodeSequence: code('126000', 'Imaging Measurement Report'),
      ContentSequence: [{ ValueType: 'CONTAINER', ConceptNameCodeSequence: code('126010', 'Imaging Measurements'), ContentSequence: groups }],
    }], { madeInClient: true });
  }, { uid: study, n, missing, track, slice, alsoFirst });
}

test('safety: a report that is not taken over opens on the images it was measured on', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const patient = others['another patient']!;
  await page.goto(`/reading?StudyInstanceUIDs=${seg},${patient}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  await foreignReport(page, seg!);
  const films = page.locator('.lw-film');
  const report = films.filter({ hasText: 'SR Foreign' });
  const study = () => page.evaluate(() => /studies\/([^/]+)/.exec((window as any).cornerstone.getEnabledElements()[0]?.viewport.getCurrentImageId?.() ?? '')?.[1]);
  const id = page.locator('[data-cy=viewport-pane] [data-part=id]').first();
  const ofPatient = async (uid: string, who: RegExp) => {
    await expect.poll(study, { timeout: 15_000 }).toBe(uid);
    await expect(id).toHaveText(who);
  };
  await report.dblclick();
  await ofPatient(seg!, /LENIEWER-SYN-SEG/);
  await films.filter({ hasNotText: 'Foreign' }).last().dblclick();
  await ofPatient(patient, /LENIEWER-SYN-001/);
  await page.waitForTimeout(2000);
  await ofPatient(patient, /LENIEWER-SYN-001/);
  await report.dblclick();
  await ofPatient(seg!, /LENIEWER-SYN-SEG/);
});

test('safety: a second report shows its own value, and one without its images says so', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${seg}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  await foreignReport(page, seg!, 1);
  await foreignReport(page, seg!, 2);
  await foreignReport(page, seg!, 3, { missing: true });
  const pane = page.locator('[data-cy=viewport-pane]').first();
  const report = (n: number) => page.locator('.lw-film').filter({ hasText: `SR Foreign ${n}` });
  await report(1).dblclick();
  await expect(pane).toContainText('21.00 mm', { timeout: 15_000 });
  // Nothing may be drawn anew by hand: the value has to be right by itself.
  await report(2).dragTo(pane);
  await expect(pane).toContainText('22.00 mm', { timeout: 15_000 });
  await expect(pane).not.toContainText('21.00 mm');
  await report(1).dblclick();
  await expect(pane).toContainText('21.00 mm', { timeout: 15_000 });
  await expect(pane).not.toContainText('22.00 mm');
  await report(3).dblclick();
  await expect(pane.locator('[data-cy=lw-item-message]')).toContainText('The images it was measured on are not open');
  await expect(pane).not.toContainText('21.00 mm');
  await expect(pane.locator('[data-cy=lw-item-identity]')).toContainText('LENIEWER-SYN-SEG');
});

test('a report shows the measurements it can, and says what is left out', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${seg}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  await foreignReport(page, seg!, 1, { alsoFirst: 'missing' });
  await foreignReport(page, seg!, 2, { alsoFirst: 'nowhere' });
  const pane = page.locator('[data-cy=viewport-pane]').first();
  for (const n of [1, 2]) {
    await page.locator('.lw-film').filter({ hasText: `SR Foreign ${n}` }).dblclick();
    await expect(pane).toContainText(`2${n}.00 mm`, { timeout: 15_000 });
    await expect(pane.locator('[data-cy=lw-report-note]')).toContainText('1 of 2 measurements is not shown here');
  }
});

test('safety: a slow report does not come back over another patient’s', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const patient = others['another patient']!;
  await page.goto(`/reading?StudyInstanceUIDs=${seg},${patient}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  await foreignReport(page, seg!, 1);
  await foreignReport(page, patient, 2);
  await page.evaluate(() => {
    const slow = (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.SeriesDescription === 'Foreign 1' && d.Modality === 'SR');
    const load = slow.load.bind(slow);
    slow.load = async (...args: unknown[]) => {
      await new Promise(f => setTimeout(f, 3000));
      return load(...args);
    };
  });
  const pane = page.locator('[data-cy=viewport-pane]').first();
  const report = (n: number) => page.locator('.lw-film').filter({ hasText: `SR Foreign ${n}` });
  await report(1).dblclick();
  await expect(pane.locator('[data-cy=lw-item-loading]')).toBeVisible();
  await report(2).dblclick();
  await expect(pane).toContainText('22.00 mm', { timeout: 15_000 });
  await page.waitForTimeout(5000);
  await expect(pane).toContainText('22.00 mm');
  await expect(pane.locator('[data-part=id]').first()).toHaveText(/LENIEWER-SYN-001/);
  // The engine's copies of the measured images are no films of their own.
  await expect(page.locator('.lw-film').filter({ hasText: 'KO Foreign' })).toHaveCount(0);
});

test('safety: two reports that follow one lesion each keep their own value', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${seg}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  const track = '1.2.3.9.77';
  await foreignReport(page, seg!, 1, { track });
  await foreignReport(page, seg!, 2, { track });
  await foreignReport(page, seg!, 3, { track, slice: 9 });
  const panes = page.locator('[data-cy=viewport-pane]');
  const report = (n: number) => page.locator('.lw-film').filter({ hasText: `SR Foreign ${n}` });
  const redraw = () => page.evaluate(() => (window as any).cornerstone.getEnabledElements().forEach((e: any) => e.viewport.render()));
  const only = async (pane: number, value: string) => {
    await expect(panes.nth(pane)).toContainText(value, { timeout: 15_000 });
    await redraw();
    await page.waitForTimeout(500);
    expect((await panes.nth(pane).innerText()).match(/2\d\.00 mm/g)).toEqual([value]);
  };
  // The same slice, there and back.
  for (const n of [1, 2, 1]) {
    await report(n).dblclick();
    await only(0, `2${n}.00 mm`);
  }
  // On the slice of the third report, the first has nothing to show.
  await report(3).dblclick();
  await only(0, '23.00 mm');
  await report(1).dblclick();
  await only(0, '21.00 mm');
  await page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(9));
  await expect(panes.first().locator('[data-part=n]').first()).toHaveText(/^10 \//);
  await redraw();
  await page.waitForTimeout(500);
  await expect(panes.first()).not.toContainText('.00 mm');
  await page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(5));
  await only(0, '21.00 mm');
  // Side by side.
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 2 }));
  await page.waitForTimeout(1000);
  await report(2).dragTo(panes.nth(1));
  await only(1, '22.00 mm');
  await only(0, '21.00 mm');
});

test('safety: one lesion measured twice in one report has each value on its own slice', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${seg}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  // 77 mm on the tenth image, 21 mm on the sixth, one tracking UID.
  await foreignReport(page, seg!, 1, { alsoFirst: 'same lesion', track: '1.2.3.8' });
  const pane = page.locator('[data-cy=viewport-pane]').first();
  await page.locator('.lw-film').filter({ hasText: 'SR Foreign 1' }).dblclick();
  await expect(pane).toContainText('77.00 mm', { timeout: 15_000 });
  await expect(pane).not.toContainText('21.00 mm');
  await page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(5));
  await expect(pane).toContainText('21.00 mm');
  await expect(pane).not.toContainText('77.00 mm');
  // Two lines on one image: each has its own label.
  await foreignReport(page, seg!, 2, { alsoFirst: 'same image', track: '1.2.3.8' });
  await page.locator('.lw-film').filter({ hasText: 'SR Foreign 2' }).dblclick();
  await expect(pane).toContainText('22.00 mm', { timeout: 15_000 });
  const labels = () => pane.locator('svg g text, svg text').evaluateAll(all => [...new Set(all.map(t => t.textContent))].sort());
  await expect.poll(labels).toEqual([': 22.00 mm', ': 77.00 mm']);
  await expect(pane.locator('.lw-dsb-label')).toHaveText('2 measurements');
});

/** A report as Leniewer writes it, made here and never sent; then nothing in Findings. */
async function takeableReport(page: Page) {
  await page.route('**/dicom-web/studies**', r => (r.request().method() === 'POST' ? r.abort() : r.continue()));
  await page.goto(`/reading?StudyInstanceUIDs=${seg}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 2 }));
  await page.waitForTimeout(1500);
  const panes = page.locator('[data-cy=viewport-pane]');
  const findings = () => page.evaluate(() => (window as any).services.measurementService.getMeasurements().map((m: any) => m.uid));
  /** The first press in another pane only makes it the active one; in this one it would start a measurement. */
  const activate = async (pane: number) => {
    const active = () => page.evaluate(n => {
      const { viewportGridService: g } = (window as any).services;
      return [...g.getState().viewports.keys()][n] === g.getActiveViewportId();
    }, pane);
    if (!(await active())) await panes.nth(pane).click({ position: { x: 60, y: 400 } });
    await expect.poll(active).toBe(true);
  };
  const measure = async (pane: number) => {
    await activate(pane);
    await page.evaluate(() => (window as any).commandsManager.runCommand('setToolActiveToolbar', { toolName: 'Length', itemId: 'Length' }));
    const n = (await findings()).length;
    const box = (await panes.nth(pane).boundingBox())!;
    // Clear of the lines there are, or it would move one of them.
    const y = box.y + box.height / 2 + 60 * n;
    await page.mouse.move(box.x + box.width / 2 - 80, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, y, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => (await findings()).length).toBe(n + 1);
  };
  await page.locator('.lw-film').filter({ hasText: 'CT Axial' }).dragTo(panes.first());
  await page.locator('.lw-film').filter({ hasText: 'CT Axial' }).dragTo(panes.nth(1));
  await page.waitForTimeout(1500);
  await measure(0);
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    const { commandsManager, services } = window as any;
    await commandsManager.runCommand('storeMeasurements', { measurementData: services.measurementService.getMeasurements(), dataSource: 'download', additionalFindingTypes: ['ArrowAnnotate'], options: { SeriesDescription: 'Takeable' } });
    services.measurementService.clearMeasurements();
  });
  await expect.poll(findings).toEqual([]);
  return { panes, findings, measure, activate, film: page.locator('.lw-film').filter({ hasText: 'SR Takeable' }) };
}

for (const how of ['by drag', 'by double click', 'read late'])
  test(`safety: a report opened ${how} leaves the reader's findings alone`, async ({ page }) => {
    test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
    const { panes, findings, measure, activate, film } = await takeableReport(page);
    if (how === 'read late')
      await page.evaluate(() => {
        const slow = (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.SeriesDescription === 'Takeable');
        const load = slow.load;
        slow.load = async () => {
          await new Promise(f => setTimeout(f, 4000));
          return load();
        };
      });
    else await measure(1);
    if (how === 'by double click') {
      await activate(0);
      await film.dblclick();
    } else await film.dragTo(panes.first());
    if (how === 'read late') await measure(1);
    const [mine] = await findings();
    // Shown with its value, as a report.
    await expect(panes.first()).toContainText(/: \d+\.\d\d mm/, { timeout: 15_000 });
    // To and fro between the panes: nothing comes or goes by itself.
    for (const n of [1, 0, 1, 0]) await activate(n);
    await page.waitForTimeout(800);
    expect(await findings()).toEqual([mine]);
    await measure(1);
    expect(await findings()).toHaveLength(2);
    await expect(page.getByText('A step did not finish')).toHaveCount(0);
  });

test("safety: a report without its image, beside a loaded segmentation, leaves the reader's findings alone", async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const { panes, findings, measure, activate, film } = await takeableReport(page);
  expect(await page.evaluate(() => (window as any).services.displaySetService.getActiveDisplaySets().some((d: any) => d.Modality === 'SEG' && d.isLoaded))).toBe(true);
  await page.evaluate(() => {
    const ds = (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.SeriesDescription === 'Takeable');
    const point = (item: any) => {
      for (const v of Object.values(item ?? {})) if (v && typeof v === 'object') point(v);
      if (item?.ReferencedSOPInstanceUID) item.ReferencedSOPInstanceUID = '1.2.3.4';
    };
    point(ds.instance.ContentSequence);
  });
  await film.dragTo(panes.first());
  const message = panes.first().locator('[data-cy=lw-item-message]');
  await expect(message).toContainText('The images it was measured on are not open', { timeout: 15_000 });
  await measure(1);
  await measure(1);
  const mine = await findings();
  for (const n of [0, 1, 0]) await activate(n);
  await message.locator('[data-cy=lw-item-retry]').click();
  await page.waitForTimeout(1000);
  await expect(message).toContainText('The images it was measured on are not open');
  expect(await findings()).toEqual(mine);
  expect(mine).toHaveLength(2);
  await expect(page.getByText('A step did not finish')).toHaveCount(0);
});

test('safety: a report filed under another patient than its images says so', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const { panes, findings, film } = await takeableReport(page);
  await page.evaluate(() => {
    const ds = (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.SeriesDescription === 'Takeable');
    for (const i of ds.instances) Object.assign(i, { StudyInstanceUID: '1.2.3.4.99', PatientID: 'SOMEONE-ELSE', PatientName: 'Else^Someone' });
  });
  await film.dragTo(panes.first());
  await expect(panes.first().locator('[data-cy=lw-report-note]')).toContainText('filed under another patient', { timeout: 15_000 });
  expect(await findings()).toEqual([]);
});

test('safety: after a quick drag both panes show the length of the final line', async ({ page }) => {
  test.skip(!seg, 'Set LENIEWER_SEG_STUDY');
  const { panes, measure } = await takeableReport(page);
  for (const n of [1, 2]) {
    await measure(1);
    const right = () => page.evaluate(() => (window as any).services.measurementService.getMeasurements().map((m: any) => {
      const [a, b] = (window as any).cornerstoneTools.annotation.state.getAnnotation(m.uid).data.handles.points;
      return `${Math.hypot(...a.map((x: number, i: number) => x - b[i])).toFixed(1)} mm`;
    }));
    await page.waitForTimeout(1200);
    expect(await right()).toHaveLength(n);
    for (const pane of [0, 1]) expect((await panes.nth(pane).locator('svg text').allTextContents()).sort()).toEqual((await right()).sort());
  }
});
