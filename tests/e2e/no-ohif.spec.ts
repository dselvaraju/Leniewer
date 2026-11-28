import { expect, test, Page } from '@playwright/test';

/**
 * Product rule: Leniewer must never look like OHIF. Checks every main route for
 * the engine's name, its cyan accent, its loading indicator and its icons in
 * Leniewer's own chrome, and that Darkroom's tokens, type and app identity are
 * in place.
 */
const current = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;

const OHIF_CYAN = ['rgb(90, 204, 230)', 'rgb(72, 207, 230)'];

async function expectDarkroom(page: Page) {
  const identity = await page.evaluate(() => {
    const body = document.body;
    const css = getComputedStyle(body);
    const icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    return {
      title: document.title,
      theme: body.dataset.lwTheme,
      font: css.fontFamily,
      iris: css.getPropertyValue('--lw-iris').trim(),
      primary: css.getPropertyValue('--primary').trim(),
      icon: icon?.href ?? '',
      iconIsOurs: icon?.dataset.leniewer === 'true',
      manifestIsOurs: document.head.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.dataset.leniewer === 'true',
    };
  });
  expect(identity.title).toBe('Leniewer');
  expect(identity.theme).toMatch(/^(reading|clinic|daylight)$/);
  expect(identity.font).toContain('Atkinson Hyperlegible Next');
  expect(identity.iris).not.toBe('');
  // The engine's --primary must point at Iris (violet, hue about 250), not its blue or cyan.
  const hue = Number(identity.primary.split(' ')[0]);
  expect(hue).toBeGreaterThan(240);
  expect(hue).toBeLessThan(260);
  expect(identity.iconIsOurs).toBe(true);
  expect(identity.manifestIsOurs).toBe(true);

  await expect(page.locator('body')).not.toContainText(/OHIF/i);

  // No element anywhere uses OHIF's cyan as its text, border or background colour.
  const cyan = await page.evaluate(colours => {
    const hits: string[] = [];
    document.querySelectorAll('body *').forEach(el => {
      const s = getComputedStyle(el);
      for (const v of [s.color, s.backgroundColor, s.borderTopColor]) {
        if (colours.includes(v)) hits.push(`${el.tagName.toLowerCase()}.${String((el as HTMLElement).className).slice(0, 60)}`);
      }
    });
    return hits;
  }, OHIF_CYAN);
  expect(cyan, 'elements in OHIF cyan').toEqual([]);

  // Leniewer chrome (header, ribbon, menus) uses only Leniewer icons.
  const foreignIcons = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        '[data-cy=leniewer-worklist] header svg, [data-cy=leniewer-layout] header svg, .lw-tool svg, .lw-menu svg, [data-cy=lw-series-tray] svg, [data-cy=lw-inspector] svg, [data-cy=lw-inspector-rail] svg, .lw-dialog svg'
      )
    ).filter(svg => !svg.classList.contains('lw-icon') && !svg.closest('[data-cy=leniewer-logo]')).length
  );
  expect(foreignIcons, 'icons not from the Leniewer set').toBe(0);
}

test('worklist is Darkroom, not OHIF', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-cy=leniewer-worklist]')).toBeVisible({ timeout: 30_000 });
  await expectDarkroom(page);

  // Room light switches the theme and is remembered.
  await page.locator('[data-cy=lw-room-light]').click();
  await page.locator('[data-cy=lw-theme-daylight]').click();
  await expect(page.locator('body')).toHaveAttribute('data-lw-theme', 'daylight');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-lw-theme', 'daylight');
  await expectDarkroom(page);
});

test('reading view is Darkroom, not OHIF', async ({ page }) => {
  test.skip(!current || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
  await expectDarkroom(page);
  await expect(page.locator('[data-cy=leniewer-regulatory-label]')).toContainText('Not cleared for diagnostic use');
});
