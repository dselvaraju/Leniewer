import { expect, test } from '@playwright/test';
import { ReviewFacts, reviewNotes } from '../../extensions/leniewer-core/src/report/reviewNotes';

const ready: ReviewFacts = {
  open: true, canSave: true, findings: 'Text', impression: 'Text', status: 'draft', versions: [], unchecked: [], others: [], notOpen: { lines: [], images: 0 }, keyImagesNotSaved: 0,
};
const look = (change: Partial<ReviewFacts> = {}) => {
  const { notes, blocked } = reviewNotes({ ...ready, ...change });
  return { texts: notes.map(n => n.text), blocked: [...blocked].sort() };
};
const SAVING = ['final', 'save'];

test('nothing to look at: nothing is said, nothing is blocked', () => {
  expect(look()).toEqual({ texts: [], blocked: [] });
});

test('what blocks', () => {
  expect(look({ open: false, findings: '', impression: '' })).toEqual({ texts: ['The study of this report is not open.'], blocked: ['final', 'print', 'save'] });
  expect(look({ twoTexts: true, canSave: false }).blocked).toEqual(['final', 'print', 'save']);
  expect(look({ refused: 'Two people.' })).toEqual({ texts: ['Two people.'], blocked: SAVING });
  expect(look({ findings: ' ', impression: '\n' })).toEqual({ texts: ['Write findings or an impression first.'], blocked: SAVING });
  expect(look({ status: 'final', savedFinal: true })).toEqual({ texts: [], blocked: SAVING });
  const changed = look({ status: 'changed', savedFinal: true });
  expect(changed.blocked).toEqual(['save']);
  expect(changed.texts[0]).toMatch(/^This report was marked final\. Mark final saves a new final version/);
  expect(look({ status: 'changed', savedFinal: false })).toEqual({ texts: [], blocked: [] });
});

test('what only warns', () => {
  const warns = (change: Partial<ReviewFacts>) => {
    const { texts, blocked } = look(change);
    expect(blocked).toEqual([]);
    return texts;
  };
  expect(warns({ impression: '' })).toEqual(['Impression is empty.']);
  expect(warns({ findings: '' })).toEqual(['Findings text is empty.']);
  expect(warns({ versions: ['A', 'B'] })).toEqual(['Patient details differ between series. The report will be saved as: A. Other series say:']);
  expect(warns({ unchecked: ['1 series is still loading.'] })).toEqual(['1 series is still loading. A saved report may be missing.']);
  expect(warns({ others: [{ relation: 'prior', date: '1 Jan 2026' }, { relation: 'different', date: '3 Feb 2026' }, { relation: 'unconfirmed', date: '' }] })).toEqual([
    "Multiple patients: the study of 3 Feb 2026 is another patient's. Nothing of it is in this report.",
    'Patient not confirmed: a study without a date. Nothing of it is in this report.',
  ]);
  expect(warns({ notOpen: { lines: ['Length: 5 mm'], images: 0 } })).toEqual(['The saved report has 1 finding that is not open here. Saving again leaves it out. A print says so too.']);
  expect(warns({ notOpen: { lines: ['a', 'b'], images: 1 } })).toEqual(['The saved report has 2 findings and 1 key image that are not open here. Saving again leaves them out. A print says so too.']);
  expect(warns({ otherReport: 'A newer one.' })).toEqual(['A newer one. Saving adds a second report beside it.']);
  expect(warns({ notOpen: 'unknown' })[0]).toMatch(/^The saved report was not read here: .* Saving again or printing may leave out findings and key images that it has\.$/);
  expect(warns({ keyImagesNotSaved: 2 })).toEqual(['2 key images are named in this report but not saved to the archive as key images.']);
});

test('what blocks comes first', () => {
  expect(look({ impression: '', status: 'changed', savedFinal: true }).texts).toEqual([expect.stringContaining('marked final'), 'Impression is empty.']);
});

test('an archive without reports: nothing is said of saving, and paper still warns of two people', () => {
  expect(look({ canSave: false, findings: '', impression: '', keyImagesNotSaved: 1 })).toEqual({ texts: [], blocked: [] });
  expect(look({ canSave: false, notOpen: { lines: ['a'], images: 0 } }).texts).toEqual(['The saved report has 1 finding that is not open here. A print says so too.']);
  expect(look({ canSave: false, refused: 'cannot be saved' }).texts).toEqual(['More than one patient in this study. Check whose report this is.']);
});
