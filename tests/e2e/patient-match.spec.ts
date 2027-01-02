import { expect, Page, Route, test } from '@playwright/test';
import { openCard, pick } from './dock';

/**
 * Same patient, right order (docs/features/patient-match-and-order.md) in the
 * worklist and the reading view. The rule itself is tested row by row in
 * tests/unit/patient-match.spec.ts; here, that every place asks it.
 */
const ct = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;
const cr = process.env.LENIEWER_CR_STUDY;
const crPrior = process.env.LENIEWER_CR_PRIOR_STUDY;
const crOther = process.env.LENIEWER_CR_OTHER_STUDY;
const mg = process.env.LENIEWER_MG_STUDY;
/** Row of the decision table: the study being read and the other one. */
const pairs = new Map(
  (process.env.LENIEWER_MATCH_STUDIES ?? '')
    .split('/')
    .filter(Boolean)
    .map(p => p.split(':'))
    .map(([row, uids]) => [Number(row), uids.split(',')] as const)
);

test.use({ viewport: { width: 1440, height: 1000 } });

const tray = (page: Page) => page.locator('[data-cy=lw-series-tray]');
const section = (page: Page, relation: string) => page.locator(`[data-cy=lw-tray-${relation}]`);
const paneTags = (page: Page) => page.locator('[data-cy=viewport-pane] [data-cy=lw-viewport-study-tag]');
const slot = (page: Page) => page.locator('[data-cy=lw-empty-slot]');
const chip = (page: Page) => page.locator('[data-cy=leniewer-prior-chip]');
const unconfirmed = (page: Page) => page.locator('[data-cy=lw-patient-unconfirmed]');
const multiple = (page: Page) => page.locator('[data-cy=leniewer-patient-banner]', { hasText: 'Multiple patients' });
const read = (page: Page, ...uids: (string | undefined)[]) => page.goto(`/reading?StudyInstanceUIDs=${uids.join(',')}`);

/** The study in each pane, in order; undefined for an empty one. No panes before the grid is up. */
const hung = (page: Page): Promise<(string | undefined)[]> =>
  page.evaluate(() => {
    const { viewportGridService, displaySetService } = (window as any).services ?? {};
    if (!document.querySelector('[data-viewportid]')) return [];
    return [...viewportGridService.getState().viewports.values()].map(
      (v: any) => displaySetService.getDisplaySetByUID(v.displaySetInstanceUIDs?.[0] ?? '')?.StudyInstanceUID
    );
  });

/** The first picture is drawn, so the arrangement has been made. */
const drawn = (page: Page) => expect(paneTags(page).first()).toBeVisible({ timeout: 30_000 });

type Expected = {
  row: number;
  relation: string;
  tag: string;
  /** Text of the study's head in the series list. */
  head: string;
  gap?: string;
  note?: string;
  hangs?: boolean;
  listed?: boolean;
};

const ROWS: Expected[] = [
  { row: 1, relation: 'prior', tag: 'Prior', head: 'Prior', gap: '5 mo earlier', hangs: true },
  { row: 7, relation: 'prior', tag: 'Prior', head: 'Prior', gap: '5 mo earlier', note: 'No birth date to check', hangs: true },
  { row: 9, relation: 'unconfirmed', tag: 'Patient not confirmed', head: 'Patient not confirmed', note: 'Check before comparing: birth date missing in one study (One, Ann)' },
  { row: 18, relation: 'different', tag: 'Different patient', head: 'Different patient', note: 'different ID, different name (Two, Bob', listed: false },
  { row: 21, relation: 'unconfirmed', tag: 'Patient not confirmed', head: 'Patient not confirmed', note: 'different ID issuer' },
  { row: 23, relation: 'unconfirmed', tag: 'Patient not confirmed', head: 'Patient not confirmed', note: 'placeholder ID, placeholder name' },
  { row: 25, relation: 'prior', tag: 'Prior', head: 'Prior', gap: '5 mo earlier', hangs: true },
  { row: 28, relation: 'newer', tag: 'Newer', head: 'Newer', gap: '6 mo later' },
  { row: 30, relation: 'same-day', tag: 'Same day', head: 'Same day' },
  { row: 31, relation: 'undated', tag: 'Order not known', head: 'Order not known' },
];

for (const { row, relation, tag, head, gap, note, hangs, listed = true } of ROWS) {
  test(`row ${row}, reading view: ${tag} in every place`, async ({ page }) => {
    test.skip(!pairs.has(row), 'Set LENIEWER_MATCH_STUDIES');
    const [current, other] = pairs.get(row)!;
    await read(page, current, other);
    await drawn(page);
    await expect(section(page, relation).locator('.lw-tray-study-tag')).toHaveText(head, { timeout: 20_000 });
    if (gap) await expect(section(page, relation).locator('[data-cy=lw-tray-gap]')).toHaveText(gap);
    else await expect(section(page, relation).locator('[data-cy=lw-tray-gap]')).toHaveCount(0);
    const line = section(page, relation).locator('[data-cy=lw-match-note]');
    if (note) await expect(line).toContainText(note);
    else await expect(line).toHaveCount(0);

    // Patient capsule, and the count beside Prior.
    await expect(chip(page)).toHaveCount(hangs ? 1 : 0);
    await expect(unconfirmed(page)).toHaveCount(relation === 'unconfirmed' ? 1 : 0);
    await expect(multiple(page)).toHaveCount(relation === 'different' ? 1 : 0);

    // Panes: only a confirmed prior is there without being asked for.
    await expect.poll(() => hung(page)).toEqual(hangs ? [current, other] : [current]);
    if (!hangs) await section(page, relation).locator('[data-cy=lw-series-thumb]').first().click();
    await expect.poll(async () => (await hung(page)).includes(other)).toBe(true);
    await expect(paneTags(page).filter({ hasText: tag }).first()).toHaveText(new RegExp(`^${tag}( · .+)?$`), { timeout: 15_000 });
    if (relation !== 'prior') await expect(paneTags(page).filter({ hasText: 'Prior' })).toHaveCount(0);
  });

  test(`row ${row}, worklist: ${listed ? `${tag}, ${hangs ? 'ticked' : 'not ticked'}` : 'not listed under this ID'}`, async ({ page }) => {
    test.skip(!pairs.has(row), 'Set LENIEWER_MATCH_STUDIES');
    const [current, other] = pairs.get(row)!;
    await page.goto('/');
    await expect(page.locator('[data-cy=leniewer-worklist-row]').first()).toBeVisible({ timeout: 30_000 });
    await page.keyboard.press('/');
    await page.keyboard.type(row === 23 ? 'UNKNOWN' : `LENIEWER-PM-${String(row).padStart(2, '0')}`);
    const mine = page.locator('[data-cy=leniewer-worklist-row]', { hasText: `Row ${row} reading` });
    await expect(page.locator('[data-cy=leniewer-worklist-row]').filter({ hasNotText: `Row ${row} ` })).toHaveCount(0);
    await mine.click();
    const open = page.locator('[data-cy=leniewer-worklist-open]');
    if (!listed) {
      await expect(page.locator('[data-cy=lw-wl-no-others]')).toHaveText('No other studies with this ID');
      return;
    }
    const list = page.locator('[data-cy=leniewer-worklist-priors]');
    const item = list.locator('li', { hasText: `Row ${row} other` });
    await expect(item).toHaveAttribute('data-relation', relation);
    await expect(item.locator('[data-cy=lw-wl-relation]')).toHaveText(gap ? `${tag}, ${gap}` : tag);
    if (note) await expect(item.locator('[data-cy=lw-match-note]')).toContainText(note);
    const box = item.locator('input');
    if (hangs) {
      await expect(box).toBeChecked();
      await expect(open).toContainText('Open with 1 prior');
    } else {
      await expect(box).not.toBeChecked();
      await expect(open).not.toContainText('with');
      // The reader may tick it; that does not make it a prior.
      await box.check();
      const kind = { newer: '1 newer', 'same-day': '1 same-day', undated: '1 with order not known', unconfirmed: '1 not confirmed' }[relation]!;
      await expect(open).toContainText(`Open with ${kind}`);
    }
    await open.click();
    await expect(page).toHaveURL(new RegExp(`/reading\\?StudyInstanceUIDs=${current},${other}`));
    await expect(section(page, relation)).toBeVisible({ timeout: 30_000 });
  });
}

test('a name with only an ideographic group is shown, not "No name"', async ({ page }) => {
  test.skip(!pairs.has(25), 'Set LENIEWER_MATCH_STUDIES');
  await read(page, pairs.get(25)![0]);
  await expect(page.locator('[data-cy=leniewer-patient-banner]')).toContainText('山田, 太郎', { timeout: 30_000 });
  await expect(page.locator('body')).not.toContainText('No name');
});

test('the study being read keeps its pane when it comes last', async ({ page }) => {
  test.skip(!ct || !prior || !cr, 'Set the fixture study UIDs');
  const held: Route[] = [];
  let hold = true;
  await page.route(new RegExp(`/studies/${ct}/.*metadata`), r => (hold ? void held.push(r) : r.continue()));
  const others = Promise.all([prior, cr].map(uid => page.waitForResponse(r => new RegExp(`/studies/${uid}/.*metadata`).test(r.url()))));
  await read(page, ct, cr, prior);
  await others;
  // Nothing is hung while it is on its way.
  await expect(paneTags(page)).toHaveCount(0);
  hold = false;
  await Promise.all(held.map(r => r.continue()));
  await drawn(page);
  await expect.poll(() => hung(page)).toEqual([ct, prior]);
  await expect(paneTags(page)).toHaveText(['Current', /^Prior · .+ earlier$/], { timeout: 15_000 });
});

test('when the study being read fails, nothing takes its place, and Retry hangs it', async ({ page }) => {
  test.skip(!ct || !prior, 'Set the fixture study UIDs');
  let down = true;
  await page.route(u => u.href.includes(`${ct}/metadata`), r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await read(page, ct, prior);
  await expect(page.locator('[data-cy=lw-study-missing]')).toContainText('The current study could not be loaded', { timeout: 30_000 });
  await expect(slot(page).first()).toHaveText('Current study not loaded');
  await expect(page.locator('[data-cy=lw-banner-empty]')).toHaveText('Current study not loaded');
  await expect(page.locator('[data-cy=leniewer-patient-banner]')).toHaveCount(0);
  expect((await hung(page)).filter(Boolean)).toEqual([]);
  // It is in the series list, without a claim about it.
  await expect(section(page, 'unknown')).toBeVisible();
  await expect(section(page, 'prior')).toHaveCount(0);

  down = false;
  await page.locator('[data-cy=lw-study-missing-retry]').click();
  await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([ct, prior]);
  await expect(page.locator('[data-cy=leniewer-patient-banner]')).toBeVisible();
});

for (const order of ['prior first', 'prior last']) {
  test(`with several priors open, the one of the same modality is compared (${order} in the address)`, async ({ page }) => {
    test.skip(!cr || !crPrior || !crOther, 'Set the fixture study UIDs');
    await read(page, cr, ...(order === 'prior first' ? [crPrior, crOther] : [crOther, crPrior]));
    await drawn(page);
    await expect(section(page, 'prior')).toHaveCount(2, { timeout: 20_000 });
    await expect(chip(page)).toHaveAttribute('aria-label', '2 priors');
    await expect.poll(() => hung(page)).toEqual([cr, crPrior]);
  });
}

/** With one study open there are no tags. */
const alone = (page: Page, uid?: string) =>
  expect.poll(() => hung(page), { timeout: 30_000 }).toContain(uid);

/** Shows the arrangement's stage with a comparison slot, though nothing fills it. Again if the page was still arranging itself. */
const compare = (page: Page) =>
  expect(async () => {
    await page.evaluate(() => {
      const { hangingProtocolService: hp } = (window as any).services;
      hp.setProtocol(hp.getState().protocolId, { stageIndex: 0 });
    });
    await expect(slot(page)).toHaveCount(1, { timeout: 2_000 });
  }).toPass({ timeout: 20_000 });

test('an empty comparison slot gives its reason', async ({ page }) => {
  test.skip(!cr || !crPrior, 'Set the fixture study UIDs');
  await read(page, cr);
  await alone(page, cr);
  await compare(page);
  await expect(slot(page)).toHaveText('Prior not opened', { timeout: 15_000 });
  expect(await hung(page)).toEqual([cr, undefined]);
  // Opened from the series list, it takes the slot that was waiting for it.
  await page.locator('[data-cy=lw-tray-older] [data-cy=lw-tray-older-study]').last().click();
  await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([cr, crPrior]);
});

const isIdSearch = (url: URL) => /\/studies$/.test(url.pathname) && /PatientID|00100020/i.test(url.search);

test('"No prior found" is said only after the archive was asked', async ({ page }) => {
  test.skip(!cr, 'Set the fixture study UIDs');
  let answer: 'wait' | 'none' | 'fail' = 'wait';
  const held: Route[] = [];
  const reply = (r: Route) => (answer === 'none' ? r.fulfill({ json: [] }) : r.fulfill({ status: 500, body: '' }));
  await page.route(isIdSearch, r => (answer === 'wait' ? void held.push(r) : reply(r)));
  await read(page, cr);
  await alone(page, cr);
  await compare(page);
  await expect(slot(page)).toHaveText('Looking for priors', { timeout: 15_000 });
  answer = 'none';
  await Promise.all(held.map(reply));
  await expect(slot(page)).toHaveText('No prior found');

  answer = 'fail';
  await page.reload();
  await alone(page, cr);
  await compare(page);
  await expect(slot(page)).toHaveText('Could not check for priors', { timeout: 15_000 });
  await expect(page.locator('[data-cy=lw-tray-not-checked]')).toHaveText('Could not check for priors');
});

test('the worklist says when it could not check for priors', async ({ page }) => {
  test.skip(!ct, 'Set the fixture study UIDs');
  let down = false;
  await page.route(isIdSearch, r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await page.goto('/');
  const rows = page.locator('[data-cy=leniewer-worklist-row]');
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });
  down = true;
  await rows.last().click();
  await expect(page.locator('[data-cy=lw-wl-no-others]')).toHaveText('Could not check for priors');
});

test('when the images later contradict, every place changes and the study leaves its slot', async ({ page }) => {
  test.skip(!pairs.has(1), 'Set LENIEWER_MATCH_STUDIES');
  const [current, other] = pairs.get(1)!;
  await read(page, current, other);
  await drawn(page);
  await expect.poll(() => hung(page)).toEqual([current, other]);
  await expect(section(page, 'prior')).toBeVisible();
  await page.evaluate(uid => {
    const { displaySetService } = (window as any).services;
    // As when more of a study arrives and says something else.
    const ds = displaySetService.getActiveDisplaySets().find((d: any) => d.StudyInstanceUID === uid);
    // Every image: the first one shown need not be the first that the archive sent.
    ds.instances.forEach((i: any) => (i.PatientSex = 'M'));
    displaySetService._broadcastEvent(displaySetService.EVENTS.DISPLAY_SETS_CHANGED, displaySetService.getActiveDisplaySets());
  }, other);
  await expect(section(page, 'unconfirmed').locator('[data-cy=lw-match-note]')).toContainText('different sex');
  await expect(section(page, 'prior')).toHaveCount(0);
  await expect(unconfirmed(page)).toBeVisible();
  await expect(chip(page)).toHaveCount(0);
  await expect.poll(() => hung(page)).toEqual([current, undefined]);
  await expect(slot(page)).toHaveText('Possible prior: patient not confirmed');
  // The reader puts it there: now it stays, with its tag.
  await page.evaluate(() => {
    const { viewportGridService: grid } = (window as any).services;
    grid.setActiveViewportId([...grid.getState().viewports.keys()][1]);
  });
  await section(page, 'unconfirmed').locator('[data-cy=lw-series-thumb]').first().click();
  await expect.poll(() => hung(page)).toEqual([current, other]);
  await expect(paneTags(page).nth(1)).toHaveText('Patient not confirmed');
});

test('MPR of the pane with the prior shows the prior, with its tag', async ({ page }) => {
  test.skip(!ct || !prior, 'Set the fixture study UIDs');
  await read(page, ct, prior);
  await drawn(page);
  await expect.poll(() => hung(page)).toEqual([ct, prior]);
  await page.locator('[data-cy=viewport-pane]').nth(1).click({ position: { x: 150, y: 250 } });
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-viewportid="mpr-axial"]')).toBeVisible({ timeout: 20_000 });
  expect(await hung(page)).toEqual([prior, prior, prior]);
  await expect(paneTags(page).first()).toHaveText(/^Prior · .+ earlier$/);
  // And back to the comparison.
  await pick(page, 'leniewer.mpr');
  await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([ct, prior]);
});

test('an arrangement that fails does not give the pane to another study', async ({ page }) => {
  test.skip(!ct || !cr || !mg, 'Set the fixture study UIDs');
  await read(page, ct, cr, mg);
  await drawn(page);
  await page.evaluate(() => {
    const { hangingProtocolService: hp, displaySetService } = (window as any).services;
    hp.run({ displaySets: [...displaySetService.getActiveDisplaySets()].reverse() }, 'no-such-arrangement');
  });
  await expect.poll(async () => (await hung(page)).filter(Boolean)).toEqual([ct]);
  await expect(paneTags(page).first()).toHaveText('Current');
});

test('the patient’s name is not cut off by the warnings beside it', async ({ page }) => {
  test.skip(!pairs.has(9) || !pairs.has(18), 'Set LENIEWER_MATCH_STUDIES');
  await read(page, pairs.get(9)![0], pairs.get(9)![1], pairs.get(18)![1]);
  await expect(unconfirmed(page)).toBeVisible({ timeout: 30_000 });
  await expect(multiple(page)).toBeVisible();
  const name = page.locator('[data-cy=leniewer-patient-banner]').getByText('One, Ann', { exact: true });
  expect(await name.evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true);
});

test('a finding says which study it is on', async ({ page }) => {
  test.skip(!pairs.has(28), 'Set LENIEWER_MATCH_STUDIES');
  const [current, newer] = pairs.get(28)!;
  await read(page, current, newer);
  await drawn(page);
  await section(page, 'newer').locator('[data-cy=lw-series-thumb]').first().click();
  await expect(paneTags(page).first()).toHaveText(/^Newer · .+ later$/, { timeout: 15_000 });
  await openCard(page, 'findings');
  await pick(page, 'Length');
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.5);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5);
  await expect(page.locator('[data-cy=lw-finding-relation]')).toHaveText(/^Newer, \d\d \w+ \d{4}$/, { timeout: 15_000 });
});

test('a study that did not come is named by the same rule', async ({ page }) => {
  test.skip(!pairs.has(28), 'Set LENIEWER_MATCH_STUDIES');
  const [current, newer] = pairs.get(28)!;
  await page.route(u => u.href.includes(`${newer}/metadata`), r => r.fulfill({ status: 500, body: '' }));
  await read(page, current, newer);
  await expect(page.locator('[data-cy=lw-study-missing]')).toContainText('The newer study could not be loaded', { timeout: 30_000 });
});
