import { BrowserContext, expect, Page, test } from '@playwright/test';
import { finishReport, openCard, openReview, review } from './dock';
import { PretendArchive } from './pretendArchive';

/**
 * Two windows of one browser: no text and no key image of one is lost to the
 * other (docs/features/compare-and-small-screens.md, C1 to C5, C10).
 */
const { LENIEWER_FINDINGS_STUDY: study, LENIEWER_OTHER_PATIENT_STUDY: other } = process.env;
test.skip(!study || !other, 'Set the fixture study UIDs');

const field = (page: Page, name = 'findings') => page.locator(`[data-cy=leniewer-report-${name}]`);
const two = (page: Page) => page.locator('[data-cy=lw-two-texts]');
const note = (page: Page, id: string) => review(page).locator(`[data-note=${id}]`);
const press = (page: Page, how: string) => review(page).locator(`[data-cy=leniewer-report-${how}]`);

async function open(page: Page, uid: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${uid}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements().some((e: any) => e.viewport.getCurrentImageId?.()), undefined, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
  await openCard(page, 'report');
}
/** A window that can be made to miss the news from others, as one that the computer put to sleep. */
async function window2(context: BrowserContext, uid: string) {
  const page = await context.newPage();
  await page.addInitScript(() =>
    window.addEventListener('storage', e => (window as any).asleep && e.stopImmediatePropagation(), true)
  );
  await open(page, uid);
  return page;
}
const sleep = (page: Page, asleep: boolean) => page.evaluate(on => ((window as any).asleep = on), asleep);

test('safety: two patients in two windows: every draft and key image stays, in any order', async ({ page, context }) => {
  await open(page, study!);
  const there = await window2(context, other!);
  await field(page).fill('First');
  await field(there).fill('Second');
  await field(page, 'impression').fill('First impression');
  await field(there, 'impression').fill('Second impression');
  await page.keyboard.press('Escape');
  for (const p of [page, there, page]) {
    await p.locator('[data-cy=viewport-pane]').first().focus().catch(() => undefined);
    await p.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await p.keyboard.press('k');
    await p.waitForTimeout(200);
  }
  // Flagged and taken back in the first, flagged in the second.
  await page.reload();
  await there.reload();
  for (const [p, text, images] of [[page, 'First', 'Flag key images with K to attach them.'], [there, 'Second', '1 key image will be attached.']] as const) {
    await expect(p.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
    await openCard(p, 'report');
    await expect(field(p)).toHaveValue(text);
    await expect(field(p, 'impression')).toHaveValue(`${text} impression`);
    await expect(p.locator('[data-cy=leniewer-report-keyimages]')).toHaveText(images);
  }
});

test('safety: one study in two windows is one draft, and the caret stays', async ({ page, context }) => {
  await open(page, study!);
  const there = await window2(context, study!);
  await field(page).fill('Lungs clear.');
  await expect(field(there)).toHaveValue('Lungs clear.');
  await expect(there.locator('[data-cy=lw-draft-changed]')).toHaveText(/^Changed in another window, \d/);
  await expect(page.locator('[data-cy=lw-draft-changed]')).toHaveCount(0);

  // By turns, each typing at its own end: no letter goes.
  let all = 'Lungs clear.';
  for (let i = 0; i < 20; i++) {
    const p = i % 2 ? page : there;
    all += ` ${i}`;
    await field(p).press('ControlOrMeta+End');
    await field(p).pressSequentially(` ${i}`);
    await expect(field(i % 2 ? there : page)).toHaveValue(all);
  }
  await expect(two(page)).toHaveCount(0);

  await field(page).evaluate((el: HTMLTextAreaElement) => {
    el.focus();
    el.setSelectionRange(5, 5);
  });
  await page.waitForTimeout(100);
  await field(there, 'findings').fill('Lungs clear, both.');
  await expect(field(page)).toHaveValue('Lungs clear, both.');
  expect(await field(page).evaluate((el: HTMLTextAreaElement) => el.selectionStart)).toBe(5);
});

test('safety: changed in two windows at once: both texts stay, nothing goes out until one is chosen', async ({ page, context }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await open(page, study!);
  const there = await window2(context, study!);
  await field(page, 'impression').fill('Same');
  await expect(field(there, 'impression')).toHaveValue('Same');
  await openReview(page);

  await sleep(there, true);
  await review(page).locator('[data-cy=lw-dialog-close]').click();
  await field(page).fill('Mine');
  await field(there).fill('Theirs');
  // The fields stay while the caret is in them.
  await expect(there.locator('[data-cy=lw-two-texts-soon]')).toBeVisible();
  await expect(field(there)).toHaveValue('Theirs');
  await expect(page.locator('[data-cy=leniewer-report-status]')).toHaveText('Choose the text first.');
  await there.locator('[data-cy=lw-two-texts-choose]').click();
  await expect(two(there).locator('h3')).toBeFocused();
  await field(page).blur();
  for (const p of [page, there]) {
    await expect(two(p)).toContainText('This report was changed in two windows. Both texts are kept. Choose one before saving.');
    await expect(two(p).locator('[data-cy=lw-two-texts-one]')).toHaveCount(2);
    await expect(two(p)).toContainText('Mine');
    await expect(two(p)).toContainText('Theirs');
    await expect(field(p)).toHaveCount(0);
  }
  await expect(two(page).locator('[data-cy=lw-two-texts-one]').first()).toContainText('In this window');
  await expect(two(page).locator('[data-cy=lw-two-texts-one]').first()).toContainText('Mine');

  await openReview(page);
  await expect(note(page, 'twoTexts')).toBeVisible();
  for (const how of ['save', 'final', 'print']) await expect(press(page, how)).toBeDisabled();
  await page.locator('[data-cy=lw-review-choose]').click();
  await expect(two(page).locator('h3')).toBeFocused();

  // Also after both are closed.
  await there.close();
  await page.reload();
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await openCard(page, 'report');
  await expect(two(page)).toContainText('Mine');
  await expect(two(page)).toContainText('Theirs');
  const again = await window2(context, study!);

  // By keyboard: the next letter goes into the text, not to the images.
  await two(page).locator('[data-cy=lw-two-texts-one]', { hasText: 'Theirs' }).locator('button').press('Enter');
  await expect(field(page)).toBeFocused();
  for (const p of [page, again]) {
    await expect(two(p)).toHaveCount(0);
    await expect(field(p)).toHaveValue('Theirs');
    await expect(field(p, 'impression')).toHaveValue('Same');
  }
  await again.locator('[data-cy=lw-draft-back]').click();
  for (const p of [page, again]) await expect(field(p)).toHaveValue('Mine');

  // And once more, this time both.
  await sleep(again, true);
  await field(page).fill('One');
  await field(again).fill('Two');
  await field(page).blur();
  await expect(two(page)).toBeVisible();
  await two(page).locator('[data-cy=lw-two-texts-both]').click();
  await expect(field(page)).toHaveValue('One\n\nFrom the other window:\nTwo');
  await expect(field(page, 'impression')).toHaveValue('Same');
  await sleep(again, false);
  await finishReport(page, 'final');
  await expect(review(page).locator('[data-cy=lw-review-status]')).toHaveText(/^Saved to the archive as final/);
  expect(archive.stored).toHaveLength(1);
  await expect(again.locator('[data-cy=leniewer-report-status]')).toHaveText('Saved to the archive as final (not signed).');
});

test('safety: letters typed in both windows at the same time are all kept, and none is a shortcut', async ({ page, context }) => {
  await open(page, study!);
  const there = await window2(context, study!);
  await sleep(there, true);
  const [a, b] = ['Liver looks normal. Risk of kidney stones.', 'Take care: fracture of rib 5, skull intact.'];
  await field(page).click();
  await field(there).click();
  await Promise.all([field(page).pressSequentially(a, { delay: 15 }), field(there).pressSequentially(b, { delay: 15 })]);
  await expect(field(page)).toBeFocused();
  await expect(field(there)).toBeFocused();
  await field(page).blur();
  await expect(two(page)).toContainText(a);
  await expect(two(page)).toContainText(b);
  await expect(page.locator('[data-cy=leniewer-report-keyimages]')).toHaveText('Flag key images with K to attach them.');
});

test('safety: a window that missed the news does not send the old text', async ({ page, context }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await page.addInitScript(() => window.addEventListener('storage', e => (window as any).asleep && e.stopImmediatePropagation(), true));
  await open(page, study!);
  const there = await window2(context, study!);
  await field(page).fill('No fracture.');
  await expect(field(there)).toHaveValue('No fracture.');
  await sleep(page, true);
  await openReview(page);
  await field(there).fill('Fracture of rib 5.');
  await press(page, 'final').click();
  await expect(review(page).locator('[data-cy=lw-review-status]')).toHaveText('The report changed while you were checking. Look again.');
  expect(archive.stored).toHaveLength(0);
});

test('safety: "Bring it back" drops no text that the other window wrote meanwhile', async ({ page, context }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await page.addInitScript(() => window.addEventListener('storage', e => (window as any).asleep && e.stopImmediatePropagation(), true));
  await open(page, study!);
  const there = await window2(context, study!);
  const conflict = async (a: string, b: string) => {
    for (const p of [page, there]) await sleep(p, true);
    await field(page).fill(a);
    await field(there).fill(b);
    for (const p of [page, there]) await sleep(p, false);
  };
  await conflict('First of a', 'First of b');
  await page.locator('[data-cy=lw-two-texts-choose]').press('Enter');
  await expect(two(page).locator('h3')).toBeFocused();
  await two(page).locator('[data-cy=lw-two-texts-one]', { hasText: 'First of a' }).locator('button').press('Enter');
  await expect(field(page)).toHaveValue('First of a');
  await expect(field(there)).toHaveValue('First of a');
  await expect(page.locator('[data-cy=lw-draft-back]')).toBeVisible();
  await conflict('Second of a', 'Second of b');
  await expect(page.locator('[data-cy=lw-two-texts-soon]')).toBeVisible();
  await expect(page.locator('[data-cy=lw-draft-back]')).toHaveCount(0);
  await page.locator('[data-cy=lw-two-texts-choose]').press('Enter');
  await two(page).locator('[data-cy=lw-two-texts-one]', { hasText: 'Second of a' }).locator('button').press('Enter');

  // This window misses what the other one writes, and brings back.
  await expect(field(there)).toHaveValue('Second of a');
  await sleep(page, true);
  await field(there).fill('Third of b');
  await page.locator('[data-cy=lw-draft-back]').press('Enter');
  await expect(field(page)).toHaveValue(/First of b[\s\S]*Second of b/);
  await page.locator('[data-cy=lw-draft-back]').press('Enter');
  await expect(field(page)).toHaveValue(/Third of b/);
});

test('a damaged draft does not stop its study from opening, nor typing', async ({ page }) => {
  await page.addInitScript(uid => sessionStorage.getItem('done') || (sessionStorage.setItem('done', '1'), localStorage.setItem(`leniewer.report.v2.${uid}`, '{}')), study!);
  await open(page, study!);
  await field(page).fill('Typed after all');
  await expect(field(page)).toHaveValue('Typed after all');
  await open(page, study!);
  await expect(field(page)).toHaveValue('Typed after all');
});

test('the choice stays while the keyboard moves on, and a key held down on it types nothing', async ({ page, context }) => {
  await open(page, study!);
  const there = await window2(context, study!);
  await sleep(there, true);
  await field(page).fill('Mine');
  await field(there).fill('Theirs');
  await there.locator('[data-cy=lw-two-texts-choose]').press('Enter');
  await two(there).locator('[data-cy=lw-two-texts-both]').focus();
  await there.keyboard.press('Tab');
  await expect(two(there)).toBeVisible();
  await there.locator('[data-cy=leniewer-report-review]').focus();
  await expect(two(there)).toBeVisible();
  await two(there).locator('[data-cy=lw-two-texts-keep]').first().focus();
  for (let i = 0; i < 4; i++) await there.keyboard.down('Enter');
  await expect(field(there)).toBeFocused();
  for (let i = 0; i < 4; i++) await there.keyboard.down('Enter');
  await there.keyboard.up('Enter');
  await expect(field(there)).toHaveValue('Theirs');
  await there.keyboard.press('Enter');
  await expect(field(there)).toHaveValue('Theirs\n');
});

test('safety: the keyboard stays in the report while the choice waits', async ({ page, context }) => {
  await open(page, study!);
  const there = await window2(context, study!);
  await sleep(there, true);
  await field(page).fill('Mine');
  await field(there).fill('Theirs');
  await expect(there.locator('[data-cy=lw-two-texts-soon]')).toBeVisible();
  await field(there).press('Shift+Tab');
  await expect(there.locator('[data-cy=lw-two-texts-choose]')).toBeFocused();
  await there.waitForTimeout(600);
  await there.keyboard.press('k');
  await expect(there.locator('[data-cy=leniewer-report-keyimages]')).toHaveText('Flag key images with K to attach them.');
  await there.keyboard.press('Enter');
  await expect(two(there).locator('h3')).toBeFocused();
});

test('safety: letters that are being put together are kept at every step', async ({ page }) => {
  await new PretendArchive().on(page);
  await open(page, study!);
  await field(page).evaluate((el: HTMLTextAreaElement) => {
    el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, 'とう');
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await open(page, study!);
  await expect(field(page)).toHaveValue('とう');
});

test('safety: text changed in the other window while the review is open is not sent', async ({ page, context }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await open(page, study!);
  const there = await window2(context, study!);
  await field(page).fill('Text');
  await expect(field(there)).toHaveValue('Text');
  await openReview(page);
  await field(there).fill('Text, changed');
  await press(page, 'final').click();
  await expect(review(page).locator('[data-cy=lw-review-status]')).toHaveText('The report changed while you were checking. Look again.');
  expect(archive.stored).toHaveLength(0);
  await expect(review(page).locator('[data-cy=lw-review-findings]')).toContainText('Text, changed');
});

test('safety: drafts and key images of an earlier version are taken over once, and a window still running it harms none', async ({ page }) => {
  const old = (findings: string, updatedAt: number) =>
    ({ [study!]: { studyInstanceUid: study, findings, impression: 'Old impression', updatedAt }, [other!]: { studyInstanceUid: other, findings: 'Other', impression: '', updatedAt: 5 } });
  await new PretendArchive().on(page);
  await page.goto('/');
  await page.evaluate(v => (localStorage['leniewer.reports.v1'] = v), JSON.stringify(old('Old', 5)));
  await open(page, study!);
  await expect(field(page)).toHaveValue('Old');
  expect(await page.evaluate(() => localStorage['leniewer.reports.v1'])).toBeUndefined();
  await field(page).fill('New');
  // The earlier version writes what it had for every study.
  await page.evaluate(v => (localStorage['leniewer.reports.v1'] = v), JSON.stringify(old('Old', 5)));
  await open(page, study!);
  await expect(field(page)).toHaveValue('New');
  await open(page, other!);
  await expect(field(page)).toHaveValue('Other');

  // One broken record hides none of the others, and no room hides none at all.
  await page.evaluate(([bad, uid]) => {
    localStorage.clear();
    localStorage['leniewer.reports.v1'] = JSON.stringify({ bad: null, ...JSON.parse(bad), [uid]: { studyInstanceUid: uid, findings: 'Undated', impression: '' } });
  }, [JSON.stringify(old('Precious', 5)), other!]);
  await open(page, other!);
  await expect(field(page)).toHaveValue('Undated');
  await page.evaluate(v => {
    localStorage.clear();
    localStorage['leniewer.reports.v1'] = v;
  }, JSON.stringify(old('Precious', 5)));
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await open(page, study!);
  await expect(field(page)).toHaveValue('Precious');
  await expect(page.locator('[data-cy=lw-draft-only-here]')).toBeVisible();
});

test('safety: a text that the browser does not keep is said', async ({ page }) => {
  await open(page, study!);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await field(page).fill('Text');
  await expect(page.locator('[data-cy=lw-draft-only-here]')).toHaveText('This text is kept in this window only. It is lost when the window closes.');
  await expect(field(page)).toHaveValue('Text');
  expect(await page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))).toBe(true);
});

test('safety: a file of this device flagged in one window is the same image in the other, where it has another number', async ({ page, context }) => {
  const root = `/pacs/dicom-web/studies/${other}`;
  const rows: any[] = await (await page.request.get(`${root}/instances?limit=3`)).json();
  const files = await Promise.all(
    rows.slice(0, 3).map(async (row, i) => {
      const url = `${root}/series/${row['0020000E'].Value[0]}/instances/${row['00080018'].Value[0]}`;
      const body = await (await page.request.get(url, { headers: { Accept: 'multipart/related; type="application/dicom"' } })).body();
      return { name: `${i}.dcm`, mimeType: 'application/dicom', buffer: body.subarray(body.indexOf('DICM') - 128, body.lastIndexOf('\r\n--')) };
    })
  );
  test.skip(files.length < 2, 'Needs two images');
  const pick = async (p: Page, which: typeof files) => {
    await p.goto('/');
    await p.locator('[data-cy=leniewer-local-files-input]').first().setInputFiles(which);
    await p.waitForFunction(() => /^dicomfile:/.test((window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.() ?? ''), null, { timeout: 30_000 });
    await p.waitForTimeout(800);
  };
  const there = await context.newPage();
  await pick(page, [files[0]]);
  await pick(there, [...files.slice(1), files[0]]);
  await page.keyboard.press('k');
  await openCard(there, 'report');
  await expect(there.locator('[data-cy=leniewer-report-keyimages]')).toHaveText('1 key image will be attached.');
  await openReview(there);
  await expect(review(there).locator('[data-cy=lw-review-key-image] [data-kind=shown]')).toHaveCount(1);
});
