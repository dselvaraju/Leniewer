import { expect, test } from '@playwright/test';
import { fits, hasModality, nameFits, questionsFor } from '../../extensions/leniewer-core/src/worklist/searchText';

const study = (name: any, more = {}) => ({ patientName: '', mrn: 'PROBE-ECG', accession: 'A-2612', description: 'CT chest', date: '20261228', modalities: 'CT\\PT', study: { name }, ...more });

test('every text is asked as ID, accession, name and description; short ones only as a whole', () => {
  expect(questionsFor('PROBE-ECG').map(q => q.what)).toEqual(['ID', 'accession', 'name', 'description']);
  expect(questionsFor('12').map(q => [q.what, q.params.disableWildcard])).toEqual([['ID', true], ['accession', true], ['name', false]]);
  expect(questionsFor(' *?\\ ')).toEqual([]);
});

test('a name of several words is asked in both orders', () => {
  for (const typed of ['One, Annabel', 'One^Annabel', 'annabel one'])
    expect(questionsFor(typed).filter(q => q.what === 'name').map(q => `${q.params.patientName}`.toLowerCase())).toEqual(['annabel*one', 'one*annabel']);
});

test('a name fits with all its words, in any order, script and name group', () => {
  const s = study({ Alphabetic: 'Müller^Ann Marie', Ideographic: '山田^太郎' });
  for (const typed of ['ann müller', 'Muller, Marie', 'ann ann', '太郎', 'marie ann mull']) expect(nameFits(s, typed), typed).toBe(true);
  for (const typed of ['ann smith', 'Mullerr']) expect(nameFits(s, typed), typed).toBe(false);
});

test('letters without a plain form are found too, and signs alone find nothing', () => {
  expect(nameFits(study('Łukasz^Søren Groß'), 'lukasz soren gross')).toBe(true);
  expect(questionsFor(' , ')).toEqual([]);
  expect(fits(study('One^Ann'), ',', {})).toBe(false);
  expect(hasModality(study('One^Ann', { modalities: '' }), ['CT'])).toBe(true);
});

test('open files are searched the same way', () => {
  const s = study('One^Ann');
  for (const typed of ['', 'probe', 'be-ecg', 'chest', '2612', 'ann one', 'on']) expect(fits(s, typed, {}), typed).toBe(true);
  for (const typed of ['pr', 'mammo', 'ann two']) expect(fits(s, typed, {}), typed).toBe(false);
  expect(fits(s, '', { startDate: '20261228', endDate: '20261228' })).toBe(true);
  expect(fits(s, '', { startDate: '20261229', endDate: '20261230' })).toBe(false);
  expect([hasModality(s, []), hasModality(s, ['PT', 'MR']), hasModality(s, ['MR'])]).toEqual([true, true, false]);
});
