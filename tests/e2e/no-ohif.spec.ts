import { expect, test, Page } from '@playwright/test';

/**
 * Product rule: Leniewer must never look like OHIF. Checks every main route for
 * the engine's name, its cyan accent, its loading indicator and its icons in
 * Leniewer's own chrome, and that Leniewer's own tokens, type and app identity are
 * in place.
 */
const current = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;

const OHIF_CYAN = ['rgb(90, 204, 230)', 'rgb(72, 207, 230)'];

async function expectLeniewer(page: Page) {
  const identity = await page.evaluate(() => {
    const body = document.body;
    const css = getComputedStyle(body);
    const icon = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    return {
      title: document.title,
      theme: body.dataset.lwTheme,
      font: css.fontFamily,
      idFont: css.getPropertyValue('--lw-font-id').trim(),
      accent: css.getPropertyValue('--lw-accent').trim(),
      outside: performance.getEntriesByType('resource').map(r => new URL(r.name)).filter(u => u.protocol.startsWith('http') && u.host !== location.host).map(String),
      primary: css.getPropertyValue('--primary').trim(),
      icon: icon?.href ?? '',
      iconIsOurs: icon?.dataset.leniewer === 'true',
      manifestIsOurs: document.head.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.dataset.leniewer === 'true',
    };
  });
  expect(identity.title).toBe('Leniewer');
  expect(identity.theme).toMatch(/^(tide|studio)$/);
  const studio = identity.theme === 'studio';
  expect(identity.font).toContain(studio ? 'Onest' : 'Manrope');
  expect(identity.idFont).toContain('Atkinson Hyperlegible Next');
  expect(identity.accent).toBe(studio ? '#2743F5' : '#8FF0D2');
  // The engine's --primary must point at the look's accent (mint 161, Studio blue 232), not its own blue or cyan.
  const hue = Number(identity.primary.split(' ')[0]);
  expect(Math.abs(hue - (studio ? 232 : 161))).toBeLessThan(2);
  expect(identity.outside, 'requests to other hosts').toEqual([]);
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

  // Leniewer chrome (capsule, strip, dock, menus) uses only Leniewer icons.
  const foreignIcons = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        '[data-cy=leniewer-worklist] header svg, [data-cy=leniewer-layout] :is(.lw-left, .lw-band, .lw-cine) svg, .lw-menu svg, [data-cy=lw-series-tray] svg, [data-cy=lw-inspector] svg, .lw-dialog svg'
      )
    ).filter(svg => !svg.classList.contains('lw-icon') && !svg.closest('[data-cy=leniewer-logo]')).length
  );
  expect(foreignIcons, 'icons not from the Leniewer set').toBe(0);
}

test('worklist is Leniewer, not OHIF', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-cy=leniewer-worklist]')).toBeVisible({ timeout: 30_000 });
  await expectLeniewer(page);

  // One press changes the look, and the workstation remembers it.
  await page.locator('[data-cy=lw-room-light]').click();
  await expect(page.locator('body')).toHaveAttribute('data-lw-theme', 'studio');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-lw-theme', 'studio');
  await expectLeniewer(page);
});

test('reading view is Leniewer, not OHIF', async ({ page }) => {
  test.skip(!current || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
  await expectLeniewer(page);
  await expect(page.locator('[data-cy=leniewer-regulatory-label]')).toContainText('Not cleared for diagnostic use');
});

test('looks chosen before Tide and Studio are carried over', async ({ page }) => {
  for (const [saved, now] of [['daylight', 'studio'], ['clinic', 'tide'], ['reading', 'tide']]) {
    await page.goto('/');
    await page.evaluate(v => localStorage.setItem('leniewer.theme', v), saved);
    await page.reload();
    await expect(page.locator('body')).toHaveAttribute('data-lw-theme', now);
  }
});

test('the page is Leniewer’s before any code has run, and for link previews', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('<title>Leniewer</title>');
  expect(html).toContain('<meta property="og:title" content="Leniewer">');
  expect(html).toMatch(/og:description" content="[^"]*Not cleared for diagnostic use/);
  expect(html).not.toMatch(/OHIF Viewer|favicon|apple-touch/);
  expect(await (await request.get('/manifest.json')).json()).toMatchObject({ name: 'Leniewer', short_name: 'Leniewer' });
  expect((await request.get('/leniewer-icon.svg')).ok()).toBe(true);
});
