import { expect, Page, test } from '@playwright/test';

/** Studies from tests/fixtures/generate_hanging.py */
const mg = process.env.LENIEWER_MG_STUDY;
const mgPrior = process.env.LENIEWER_MG_PRIOR_STUDY;
const cr = process.env.LENIEWER_CR_STUDY;
const crPrior = process.env.LENIEWER_CR_PRIOR_STUDY;
const mr = process.env.LENIEWER_MR_STUDY;

test.skip(!mg || !mgPrior || !cr || !crPrior || !mr, 'Load tests/fixtures/generate_hanging.py and set LENIEWER_MG_STUDY …');

const panes = (page: Page) => page.locator('[data-cy=viewport-pane]');

async function open(page: Page, uids: (string | undefined)[], count: number) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids.join(',')}`);
  await expect(panes(page)).toHaveCount(count, { timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
}

/** Which side of a viewport the bright breast tissue touches: the chest wall. */
async function chestWallSide(page: Page, index: number) {
  return panes(page)
    .nth(index)
    .evaluate(el => {
      const canvas = el.querySelector('canvas.cornerstone-canvas') as HTMLCanvasElement;
      const ctx = canvas.getContext('2d')!;
      const y = Math.round(canvas.height / 2);
      const lum = (x: number) => {
        const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
        return r + g + b;
      };
      const left = lum(2);
      const right = lum(canvas.width - 3);
      return left > right ? 'left' : 'right';
    });
}

test('mammography: 4-up back to back, then CC against the prior with a mirrored image corrected', async ({
  page,
}) => {
  await open(page, [mg, mgPrior], 4);
  await expect(panes(page).nth(0)).toContainText('R CC');
  await expect(panes(page).nth(1)).toContainText('L CC');
  await expect(panes(page).nth(2)).toContainText('R MLO');
  await expect(panes(page).nth(3)).toContainText('L MLO');
  // Right breast's chest wall on the right of its viewport, left breast's on the left
  await expect.poll(() => chestWallSide(page, 0)).toBe('right');
  await expect.poll(() => chestWallSide(page, 1)).toBe('left');

  // Next stage (.): CC current over CC prior
  await panes(page).nth(0).click({ position: { x: 20, y: 300 } });
  await page.keyboard.press('.');
  await expect(panes(page).nth(2)).toContainText('18 Nov 2025');
  await expect(panes(page).nth(3)).toContainText('L CC');
  // The prior LCC is stored mirrored; it still hangs chest wall on the left
  await expect.poll(() => chestWallSide(page, 3)).toBe('left');
  await expect.poll(() => chestWallSide(page, 2)).toBe('right');
});

test('radiograph: frontal against the prior; frontal and lateral without one', async ({ page }) => {
  await open(page, [cr, crPrior], 2);
  await expect(panes(page).nth(0)).toContainText('21 Nov 2026');
  await expect(panes(page).nth(0)).toContainText('Chest PA');
  await expect(panes(page).nth(1)).toContainText('02 May 2026');
  await expect(panes(page).nth(1)).toContainText('Chest PA');

  await open(page, [cr], 2);
  await expect(panes(page).nth(0)).toContainText('Chest PA');
  await expect(panes(page).nth(1)).toContainText('Chest Lateral');
});

test('MR: T1 post, T2, FLAIR and diffusion in a 2x2, localizer left out', async ({ page }) => {
  await open(page, [mr], 4);
  const expected = ['AX T1 POST', 'AX T2', 'AX FLAIR', 'AX DWI'];
  for (const [i, name] of expected.entries()) {
    await expect(panes(page).nth(i)).toContainText(name);
  }
  await expect(panes(page).filter({ hasText: 'LOC' })).toHaveCount(0);
});

test('worklist pre-selects the prior of the same modality, not just the newest', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('[data-cy=leniewer-worklist-row]');
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press('/');
  await page.keyboard.type('Chest');
  await expect(rows.filter({ hasText: 'LENIEWER-SYN-CR' }).first()).toBeVisible();
  // The search also finds descriptions, so other patients' chest CTs are listed above.
  await expect(page.locator('.lw-wl-rows')).toHaveAttribute('aria-busy', 'false');
  const current = rows.filter({ hasText: 'Chest X-ray' }).first();
  await current.click();
  const checked = page.locator('[data-cy=leniewer-worklist-priors] li').filter({ has: page.locator('input:checked') });
  await expect(checked).toHaveCount(1);
  await expect(checked).toContainText('CR');
  await current.click();
  // A row chosen just after the list changed opens once it was there for a moment.
  await page.waitForTimeout(500);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`/reading\\?StudyInstanceUIDs=${cr},${crPrior}`));
});
