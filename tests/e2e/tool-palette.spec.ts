import { expect, test } from '@playwright/test';

const petct = process.env.LENIEWER_PETCT_STUDY;

test.skip(!petct, 'Set LENIEWER_PETCT_STUDY (a study with CT and PET on one frame of reference)');

const tool = (page, id: string) => page.locator(`[data-cy="${id}"]`);

test('tool palette: labelled groups, fusion, MPR, MIP and 3D in one click each', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  const palette = page.locator('[data-cy=leniewer-tool-palette]');
  await expect(palette).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('body')).not.toContainText('OHIF');

  for (const group of ['Navigate', 'Image', 'Measure', 'Annotate', 'Views', 'Compare']) {
    await expect(palette.getByText(group, { exact: true })).toBeVisible();
  }
  for (const label of ['W/L', 'Length', 'Angle', 'Ellipse', 'MPR', '3D', 'MIP', 'Fusion']) {
    await expect(palette.getByText(label, { exact: true })).toBeVisible();
  }

  await expect(page.locator('[data-viewportid]').first()).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });

  // Four-corner overlay: identity top-left, series and slice thickness top-right
  const vp = page.locator('[data-cy=viewport-pane]').first();
  await expect(vp).toContainText(/ID\s*LENIEWER-SYN-PET/);
  await expect(vp).toContainText('Synthetic, Leniewer');
  await expect(vp).toContainText(/CT Se \d+/);
  await expect(vp).toContainText(/ST \d/);
  await expect(vp).toContainText(/Zoom/);
  await expect(vp).toContainText('Leniewer Synthetic Hospital');
  await expect(vp).toContainText('120 kV 200 mAs');

  // MIP needs a volume view, so it starts disabled on the stack view
  await expect(tool(page, 'leniewer.mip')).toBeDisabled();

  // Fusion overlays PET on the CT and toggles off again
  await tool(page, 'leniewer.fusion').click();
  await expect(tool(page, 'leniewer.fusion')).toHaveAttribute('data-active', 'true', { timeout: 15_000 });
  // The fused view names its layers, so the PET W/L is never read as CT
  await expect(page.locator('[data-cy=leniewer-fusion-badge]')).toContainText('PT on CT', { timeout: 15_000 });
  await tool(page, 'leniewer.fusion').click();
  await expect(tool(page, 'leniewer.fusion')).toHaveAttribute('data-active', 'false', { timeout: 15_000 });
  await expect(page.locator('[data-cy=leniewer-fusion-badge]')).toHaveCount(0);

  // MPR opens three reformats; MIP then works on the active volume view
  await tool(page, 'leniewer.mpr').click();
  await expect(tool(page, 'leniewer.mpr')).toHaveAttribute('data-active', 'true', { timeout: 30_000 });
  await expect(page.locator('[data-viewportid]')).toHaveCount(3, { timeout: 30_000 });
  await expect(tool(page, 'leniewer.mip')).toBeEnabled({ timeout: 15_000 });
  await tool(page, 'leniewer.mip').click();
  await expect(tool(page, 'leniewer.mip')).toHaveAttribute('data-active', 'true');

  // 3D: volume rendering plus reformats
  await tool(page, 'leniewer.3d').click();
  await expect(tool(page, 'leniewer.3d')).toHaveAttribute('data-active', 'true', { timeout: 30_000 });
  await expect(page.locator('[data-viewportid]')).toHaveCount(4, { timeout: 30_000 });
});

for (const width of [1600, 1366]) {
  test(`tool palette fits at ${width}px, with less-used tools under More`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
    const palette = page.locator('[data-cy=leniewer-tool-palette]');
    await expect(palette).toBeVisible({ timeout: 30_000 });

    const fit = await palette.evaluate(el => ({ sw: el.scrollWidth, cw: el.clientWidth }));
    expect(fit.sw).toBeLessThanOrEqual(fit.cw);
    const compare = await page.locator('[data-cy="group-leniewer.compare"]').boundingBox();
    expect(compare!.x + compare!.width).toBeLessThanOrEqual(width);

    // A folded tool is still one menu away and shows as active on the More button
    await tool(page, 'leniewer.measure.more').click();
    await page.locator('[data-cy="more-Probe"]').click();
    await expect(tool(page, 'leniewer.measure.more')).toHaveAttribute('data-active', 'true');
    await expect(tool(page, 'leniewer.measure.more')).toContainText('Probe');
  });
}

test('right-click on the image opens the tool menu; right-drag still zooms', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const menu = page.locator('[data-cy=leniewer-viewport-menu]');

  await page.mouse.click(cx, cy, { button: 'right' });
  await expect(menu).toBeVisible();
  for (const text of ['W/L', 'Soft tissue', 'Length', 'Invert', 'MPR', 'Fusion']) {
    await expect(menu.getByText(text, { exact: true })).toBeVisible();
  }
  // Enabled items read at full strength; only disabled ones (MIP on a stack) are dimmed
  const opacity = (id: string) =>
    page.locator(`[data-cy="menu-${id}"]`).evaluate(el => Number(getComputedStyle(el).opacity));
  expect(await opacity('Zoom')).toBe(1);
  expect(await opacity('leniewer.mip')).toBeLessThan(0.6);
  const color = (id: string) => page.locator(`[data-cy="menu-${id}"]`).evaluate(el => getComputedStyle(el).color);
  expect(await color('Pan')).not.toBe(await color('leniewer.mip'));
  await page.locator('[data-cy="menu-Length"]').click();
  await expect(menu).toHaveCount(0);
  await expect(tool(page, 'Length')).toHaveAttribute('data-active', 'true');

  // Keyboard: Escape closes
  await page.mouse.click(cx, cy, { button: 'right' });
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);

  // A right-drag is a zoom, not a click: no menu
  await page.mouse.move(cx, cy);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(cx, cy - 60, { steps: 6 });
  await page.mouse.up({ button: 'right' });
  // Give any late contextmenu/click handler time to (wrongly) open the menu
  await page.waitForTimeout(600);
  await expect(menu).toHaveCount(0);
});

test('settings: corner text and ribbon labels can be turned off and persist', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  const corner = page.locator('[data-cy=viewport-overlay-top-left]').first();
  await expect(corner).toBeVisible({ timeout: 30_000 });

  await page.locator('[data-cy=leniewer-settings-menu]').click();
  await page.locator('[data-cy=open-settings]').click();
  const settings = page.locator('[data-cy=leniewer-settings]');
  await expect(settings).toBeVisible();
  await expect(page.locator('body')).not.toContainText('OHIF');
  await page.locator('[data-cy=settings-tab-viewing]').click();
  await page.locator('[data-cy=settings-corner-text]').click();
  await page.locator('[data-cy=settings-ribbon-labels]').click();
  await page.locator('[data-cy=settings-save]').click();
  await expect(settings).toHaveCount(0);
  await expect(corner).toBeHidden();
  await expect(page.locator('[data-cy=leniewer-tool-palette]').getByText('Length', { exact: true })).toBeHidden();

  // Persists across reloads on this workstation
  await page.reload();
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-cy=viewport-overlay-top-left]').first()).toBeHidden();

  // About states the regulatory status
  await page.locator('[data-cy=leniewer-settings-menu]').click();
  await page.locator('[data-cy=open-about]').click();
  const about = page.locator('[data-cy=settings-about]');
  await expect(about).toContainText('Not cleared for diagnostic use');
  await expect(about).toContainText('has not received FDA clearance or CE marking');
  await expect(about).not.toContainText('OHIF');
  await expect(about).not.toContainText('not a medical device');

  // Shortcuts: short glyphs, no inherited segmentation entries
  await page.locator('[data-cy=settings-tab-shortcuts]').click();
  const shortcuts = page.locator('[data-cy=settings-shortcuts]');
  await expect(shortcuts).toContainText('↓');
  await expect(shortcuts).toContainText('PgDn');
  await expect(shortcuts).not.toContainText('Brush');
  await page.locator('[data-cy=settings-tab-about]').click();
  await page.locator('[data-cy=settings-reset]').click();
  await page.locator('[data-cy=settings-save]').click();
  await expect(page.locator('[data-cy=viewport-overlay-top-left]').first()).toBeVisible();
});
