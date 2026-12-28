import { expect, test } from '@playwright/test';
import { missingParts } from '../../extensions/leniewer-core/src/errors/engineParts';
import { explainedElsewhere, markExplained, noticeText } from '../../extensions/leniewer-core/src/errors/noticeText';
import { leadName } from '../../extensions/leniewer-core/src/nonImage/data/ecg';
import { gapText, imageProblem, isRefusal } from '../../extensions/leniewer-core/src/nonImage/data/imageProblem';
import { pdfProblem } from '../../extensions/leniewer-core/src/nonImage/data/pdfProblem';
import { isSamePatient, studyOrder, studyRelation } from '../../extensions/leniewer-core/src/worklist/patientMatch';

/** The rules behind the fixes made after the gate 4 retest. No browser, no archive. */
test('the gap is called empty only when every missing slice was drawn as empty', () => {
  const v = { name: 'CT', total: 40, have: 30, failed: 10, stalled: true, blanked: true };
  expect(gapText([v])).toContain('drawn as empty');
  // A 4D series, whose frames cannot be emptied.
  expect(gapText([{ ...v, blanked: false }])).toBe('The gap may look like tissue. Do not read or measure on this view.');
  expect(gapText([v, { ...v, blanked: false }])).not.toContain('empty');
  expect(gapText([v, { ...v, have: 40, blanked: false }])).toContain('drawn as empty');
});

const ann = { StudyInstanceUID: '1', PatientID: 'A1', PatientName: 'Ann^One', PatientBirthDate: '19700101', StudyDate: '20260601' };
const before = { ...ann, StudyDate: '20260101' };
test('prior is said only of the same patient', () => {
  const relation = (other: object) => studyRelation('1', ann, { ...before, StudyInstanceUID: '2', ...other });
  expect(studyRelation('1', ann, ann)).toBe('current');
  expect(relation({})).toBe('prior');
  expect(relation({ PatientID: 'B2' })).toBe('unconfirmed');
  expect(relation({ PatientID: undefined })).toBe('unconfirmed');
  expect(relation({ PatientName: 'Bob^Two' })).toBe('unconfirmed');
  expect(relation({ PatientBirthDate: '19800101' })).toBe('unconfirmed');
  // The same number given out by two hospitals.
  expect(studyRelation('1', { ...ann, IssuerOfPatientID: 'North' }, { ...ann, StudyInstanceUID: '2', IssuerOfPatientID: 'South' })).toBe('unconfirmed');
  expect(relation({ IssuerOfPatientID: 'North' })).toBe('prior');
  expect(studyRelation('1', undefined, { ...ann, StudyInstanceUID: '2' })).toBe('unknown');
  expect(isSamePatient({ mrn: '', name: 'A' }, { mrn: '', name: 'A' })).toBe(false);
});

test('another patient is passed over when priors are hung', () => {
  const bob = { ...ann, StudyInstanceUID: '2', PatientID: 'B2' };
  const older = { ...before, StudyInstanceUID: '3' };
  const all = [ann, bob, older];
  expect(all.map(s => studyOrder(s, all))).toEqual([0, -1, 1]);
});

test('a label and a coded lead that differ are both shown', () => {
  const name = (label?: string, source?: string) => leadName({ label, source }, 0);
  expect(name('aVR', '-aVR')).toBe('aVR (coded as -aVR)');
  expect(name('V1', 'MCL1')).toBe('V1 (coded as MCL1)');
  expect(name('CH1', 'Lead II')).toBe('CH1 (coded as Lead II)');
  expect(name('II', 'Lead II')).toBe('II');
  expect(name('avr', 'aVR')).toBe('avr');
  expect(name(undefined, 'Lead V4')).toBe('V4');
});

test('only a fault in the document is called damage', () => {
  const kind = (name: string, message: string) => pdfProblem(Object.assign(new Error(message), { name })).kind;
  expect(kind('InvalidPDFException', 'Invalid PDF structure.')).toBe('damaged');
  expect(kind('FormatError', 'Bad stream')).toBe('damaged');
  expect(kind('PasswordException', 'No password given')).toBe('unsupported');
  expect(kind('Error', 'PDF worker stopped')).toBe('failed');
  expect(kind('Error', 'Setting up fake worker failed')).toBe('failed');
  expect(kind('RangeError', 'Array buffer allocation failed')).toBe('failed');
});

test('a message that is not a fault never becomes one', () => {
  const say = (type: string) => noticeText({ title: 'Report', message: 'Stored as 1.2.840.10008.5.1.4.1.1.88', type });
  expect(say('error').title).toBe('A step did not finish');
  for (const type of ['success', 'info', 'warning']) {
    expect(say(type).title).toBe('Report');
    expect(say(type).message).not.toMatch(/did not finish|1\.2\.840/);
  }
});

test('a lost request is silent only where a message is on screen', () => {
  for (const message of ['Failed to fetch', 'Unable to decode audio data']) {
    const e = new Error(message);
    expect(explainedElsewhere(e)).toBe(false);
    markExplained({ error: e });
    expect(explainedElsewhere(e)).toBe(true);
  }
});

test('a refused sign-in is recognised in every shape the engine reports it', () => {
  for (const e of [{ status: 401 }, { error: { status: 403 } }, { request: { status: 401 } }, { error: { request: { status: 403 } } }, new Error("Couldn't retrieve /frames/1 got status 403")]) {
    expect(isRefusal(e)).toBe(true);
    expect(imageProblem(e).message).toContain('did not accept your sign-in');
  }
  expect(isRefusal({ status: 500 })).toBe(false);
  expect(isRefusal(undefined)).toBe(false);
});

test('the startup check names what the engine lacks', () => {
  expect(missingParts({ 'a.run': () => {}, 'b.show': undefined, 'c.get': 3 })).toEqual(['b.show', 'c.get']);
});
