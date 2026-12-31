import { expect, test } from '@playwright/test';

/**
 * Worklist v3: studies not yet opened on this workstation are marked, the
 * "Not yet opened" list filters to them, columns sort, and the reader's
 * filters can be saved as a named list that survives a reload.
 */
const current = process.env.LENIEWER_CURRENT_STUDY;

test.skip(!current, 'Set LENIEWER_CURRENT_STUDY');

test('worklist: unread marks, sorting and saved lists', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('[data-cy=leniewer-worklist-row]');
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });

  // Fresh workstation: every study is unread.
  const total = await rows.count();
  await expect(page.locator('[data-cy=lw-unread-dot]')).toHaveCount(total);

  // Open the current study, come back: it is no longer marked unread.
  await page.goto(`/reading?StudyInstanceUIDs=${current}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.goto('/');
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-cy=lw-unread-dot]')).toHaveCount(total - 1);

  // "Not yet opened" hides it.
  await page.locator('[data-cy=lw-list-unread]').click();
  await expect(rows).toHaveCount(total - 1);
  await page.locator('[data-cy=lw-list-unread]').click();
  await expect(rows).toHaveCount(total);

  // Sorting by patient name, both directions, from the headings of the compact table.
  await page.keyboard.press('Escape');
  await page.locator('[data-cy=lw-view-compact]').click();
  const names = async () => (await rows.locator('td:nth-child(2)').allInnerTexts()).map(t => t.toUpperCase());
  await page.getByRole('button', { name: 'Patient' }).click();
  const asc = await names();
  expect(asc).toEqual([...asc].sort());
  await page.getByRole('button', { name: 'Patient' }).click();
  const desc = await names();
  expect(desc).toEqual([...asc].reverse());

  // Save CT as a list; it is restored after a reload.
  await page.getByRole('button', { name: 'CT', exact: true }).click();
  await page.locator('[data-cy=lw-save-list]').click();
  await page.locator('[data-cy=lw-list-name]').fill('CT reads');
  await page.locator('[data-cy=lw-list-save]').click();
  await expect(page.locator('[data-cy=lw-saved-list]', { hasText: 'CT reads' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('.lw-wl-table')).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-cy=lw-saved-list]', { hasText: 'CT reads' }).click();
  await expect(page.getByRole('button', { name: 'CT', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
