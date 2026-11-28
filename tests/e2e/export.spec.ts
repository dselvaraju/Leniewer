import { execFileSync } from 'node:child_process';
import { expect, Page, test } from '@playwright/test';

// The prior CT alone: one series of synthetic images (no real patient data).
const study = process.env.LENIEWER_PRIOR_STUDY;

test.skip(!study, 'Set LENIEWER_PRIOR_STUDY');

async function openStudy(page: Page) {
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
}

const openExport = async (page: Page) => {
  await page.locator('[data-cy="leniewer.export"]').click();
  const dialog = page.locator('[data-cy=lw-export]');
  await expect(dialog).toBeVisible();
  return dialog;
};

test('export: image on screen as PNG, and the series as de-identified DICOM', async ({ page }) => {
  await openStudy(page);

  // Image: PNG of the viewport, no patient label by default
  let dialog = await openExport(page);
  await expect(page.locator('[data-cy=lw-export-dialog]')).not.toContainText('OHIF');
  await expect(dialog.locator('[data-cy=lw-export-label]')).toHaveAttribute('aria-checked', 'false');
  const [png] = await Promise.all([page.waitForEvent('download'), dialog.locator('[data-cy=lw-export-image]').click()]);
  expect(png.suggestedFilename()).toMatch(/^leniewer_CT_.*\.png$/);
  const pngBytes = require('node:fs').readFileSync(await png.path());
  expect(pngBytes.subarray(1, 4).toString()).toBe('PNG');
  expect(pngBytes.readUInt32BE(16)).toBeGreaterThan(200); // width

  // DICOM: this series, de-identified (the default), as a .zip
  dialog = await openExport(page);
  await expect(dialog.locator('[data-cy=lw-export-deidentify]')).toHaveAttribute('aria-checked', 'true');
  await expect(dialog).toContainText('200 files');
  await expect(dialog.locator('[data-cy=lw-export-burned-in]')).toHaveCount(0); // CT
  const [zip] = await Promise.all([
    page.waitForEvent('download', { timeout: 120_000 }),
    dialog.locator('[data-cy=lw-export-dicom]').click(),
  ]);
  expect(zip.suggestedFilename()).toMatch(/^ANON-[A-Z0-9]+_.*_series\.zip$/);

  // Check the files themselves with pydicom
  const report = JSON.parse(
    execFileSync(
      'python3',
      [
        '-I',
        '-c',
        `
import io, json, sys, zipfile, pydicom
z = zipfile.ZipFile(sys.argv[1])
names = [n for n in z.namelist() if n.endswith('.dcm')]
ds = [pydicom.dcmread(io.BytesIO(z.read(n))) for n in names]
print(json.dumps({
  'files': len(names),
  'readme': 'README.txt' in z.namelist(),
  'names': sorted({str(d.PatientName) for d in ds}),
  'ids': sorted({str(d.PatientID) for d in ds}),
  'studies': sorted({d.StudyInstanceUID for d in ds}),
  'series': len({d.SeriesInstanceUID for d in ds}),
  'sops': len({d.SOPInstanceUID for d in ds}),
  'removed': sorted({d.get('PatientIdentityRemoved', '') for d in ds}),
  'institution': any('InstitutionName' in d for d in ds),
  'birth': sorted({str(d.get('PatientBirthDate', '')) for d in ds}),
  'studyDate': sorted({str(d.get('StudyDate', '')) for d in ds}),
  'metaMatches': all(d.file_meta.MediaStorageSOPInstanceUID == d.SOPInstanceUID for d in ds),
  'private': any(e.tag.is_private for d in ds for e in d),
  'pixels': all(d.pixel_array.shape == (512, 512) for d in ds[:3]),
}))
`,
        await zip.path(),
      ],
      { encoding: 'utf8' }
    )
  );
  expect(report.files).toBe(200);
  expect(report.readme).toBe(true);
  expect(report.names).toHaveLength(1);
  expect(report.names[0]).toMatch(/^ANON-/);
  expect(report.ids).toEqual(report.names);
  expect(report.studies).toHaveLength(1);
  expect(report.studies[0]).not.toBe(study); // new UIDs, consistent across files
  expect(report.series).toBe(1);
  expect(report.sops).toBe(200);
  expect(report.removed).toEqual(['YES']);
  expect(report.institution).toBe(false);
  expect(report.birth).toEqual(['']);
  expect(report.studyDate).toEqual(['']);
  expect(report.metaMatches).toBe(true);
  expect(report.private).toBe(false);
  expect(report.pixels).toBe(true);

  // Turning de-identification off says plainly what the files contain
  dialog = await openExport(page);
  await dialog.locator('[data-cy=lw-export-deidentify]').click();
  await expect(dialog.locator('[data-cy=lw-export-identified]')).toBeVisible();
});
