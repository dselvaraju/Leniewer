import { execFileSync } from 'node:child_process';
import { expect, Page, test } from '@playwright/test';
import { pick } from './dock';

// The prior CT alone: one series of synthetic images (no real patient data).
const study = process.env.LENIEWER_PRIOR_STUDY;
// Synthetic CT stuffed with identifying attributes (tests/fixtures/generate_identifiable.py).
const identStudy = process.env.LENIEWER_IDENT_STUDY;

async function openStudy(page: Page, uid = study) {
  await page.goto(`/reading?StudyInstanceUIDs=${uid}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
}

const openExport = async (page: Page) => {
  await pick(page, 'leniewer.export');
  const dialog = page.locator('[data-cy=lw-export]');
  await expect(dialog).toBeVisible();
  return dialog;
};

test('export: image on screen as PNG, and the series as de-identified DICOM', async ({ page }) => {
  test.skip(!study, 'Set LENIEWER_PRIOR_STUDY');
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
  expect(zip.suggestedFilename()).toMatch(/^ANON-[A-Z0-9]+_series\.zip$/);

  // Check the files themselves with pydicom
  const report = JSON.parse(
    execFileSync(
      'python3',
      [
        // -P keeps the script and current directories off sys.path without
        // hiding the user site-packages that CI installs pydicom into.
        '-P',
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

test('export: de-identification removes Table E.1-1 attributes and the nets catch the rest', async ({ page }) => {
  test.skip(!identStudy, 'Set LENIEWER_IDENT_STUDY');
  await openStudy(page, identStudy);
  const dialog = await openExport(page);
  await expect(dialog.locator('[data-cy=lw-export-deidentify]')).toHaveAttribute('aria-checked', 'true');
  const [zip] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    dialog.locator('[data-cy=lw-export-dicom]').click(),
  ]);
  expect(zip.suggestedFilename()).toMatch(/^ANON-[A-Z0-9]+_series\.zip$/);

  const report = JSON.parse(
    execFileSync(
      'python3',
      [
        '-P',
        '-c',
        `
import io, json, sys, zipfile, pydicom
z = zipfile.ZipFile(sys.argv[1])
ds = [pydicom.dcmread(io.BytesIO(z.read(n))) for n in z.namelist() if n.endswith('.dcm')]
GONE = ['PatientBirthTime', 'OtherPatientIDs', 'PatientAddress', 'PatientTelephoneNumbers',
        'StudyDescription', 'SeriesDescription', 'PerformingPhysicianName', 'OperatorsName',
        'InstitutionName', 'StationName', 'ReasonForStudy', 'PerformedProcedureStepDescription',
        'DerivationDescription', 'ImageComments', 'ClinicalTrialSponsorName', 'ClinicalTrialProtocolID',
        'ClinicalTrialSiteID', 'ClinicalTrialSubjectID', 'ClinicalTrialTimePointID',
        'ClinicalTrialTimePointDescription', 'DeviceSerialNumber', 'ContentSequence',
        'VerifyingObserverSequence']
EMPTY = ['AccessionNumber', 'StudyID', 'ReferringPhysicianName', 'PatientBirthDate']
found, names, dates, private, kept_versions = set(), [], [], False, []
def walk(d, depth):
    global private
    for e in d:
        if e.tag.is_private: private = True
        if e.keyword in GONE: found.add(e.keyword)
        if e.VR == 'PN' and e.value and not (depth == 0 and e.keyword == 'PatientName'): names.append(e.keyword)
        if e.VR in ('DA', 'DT', 'TM') and e.value:
            (kept_versions if e.keyword == 'ContextGroupVersion' else dates).append(e.keyword)
        if e.VR == 'SQ':
            for item in e.value: walk(item, depth + 1)
for d in ds: walk(d, 0)
text = b''.join(z.read(n) for n in z.namelist() if n.endswith('.dcm'))
print(json.dumps({
  'files': len(ds),
  'found': sorted(found),
  'names': sorted(set(names)),
  'dates': sorted(set(dates)),
  'private': private,
  'contextGroupVersion': sorted(set(kept_versions)),
  'empty': sorted({k for d in ds for k in EMPTY if k in d and d[k].value}),
  'present': sorted({k for d in ds for k in EMPTY if k in d}),
  'sourceAe': any('SourceApplicationEntityTitle' in d.file_meta for d in ds),
  'sopClass': sorted({d.SOPClassUID for d in ds} | {d.file_meta.MediaStorageSOPClassUID for d in ds}),
  'transfer': sorted({d.file_meta.TransferSyntaxUID for d in ds}),
  'refClass': sorted({r.ReferencedSOPClassUID for d in ds for r in d.ReferencedImageSequence}),
  'refChanged': all(r.ReferencedSOPInstanceUID != '' for d in ds for r in d.ReferencedImageSequence),
  'sex': sorted({d.PatientSex for d in ds}), 'age': sorted({d.PatientAge for d in ds}),
  'leaks': [s for s in ['Synthetic^', 'SYN-', 'SYNACC', 'SYNSTUDY', 'SYNSTATION', 'SYNTH_SENDER',
                        'Synthetic reason', 'Synthetic Hospital', 'LENIEWER-SYN-IDENT', '20240102', '19700101']
            if s.encode() in text],
}))
`,
        await zip.path(),
      ],
      { encoding: 'utf8' }
    )
  );
  expect(report.files).toBe(3);
  expect(report.found).toEqual([]);
  expect(report.names).toEqual([]);
  expect(report.dates).toEqual([]);
  expect(report.private).toBe(false);
  expect(report.contextGroupVersion).toEqual(['ContextGroupVersion']); // coding metadata, not a date
  expect(report.present).toEqual(['AccessionNumber', 'PatientBirthDate', 'ReferringPhysicianName', 'StudyID']);
  expect(report.empty).toEqual([]);
  expect(report.sourceAe).toBe(false);
  expect(report.sopClass).toEqual(['1.2.840.10008.5.1.4.1.1.2']);
  expect(report.transfer).toHaveLength(1);
  expect(report.refClass).toEqual(['1.2.840.10008.5.1.4.1.1.2']);
  expect(report.sex).toEqual(['M']); // Retain Patient Characteristics
  expect(report.age).toEqual(['054Y']);
  expect(report.leaks).toEqual([]);
});
