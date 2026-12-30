import { expect, test } from '@playwright/test';
import { headline } from '../../extensions/leniewer-core/src/worklist/headline';
import { sortStudies } from '../../extensions/leniewer-core/src/worklist/headline';

const base = { searching: false, error: null, found: 43, unopened: 12, unopenedOnly: false, limited: false, failed: [] as string[], archive: 'Local Orthanc', asked: '' };

test('the headline says what is listed', () => {
  const says = (o: Partial<typeof base> | { error: string }) => {
    const h = headline({ ...base, ...o } as any);
    return [h.first, `${h.count ?? ''} ${h.second}`.trim(), h.warn ?? false, h.action];
  };
  expect(says({})).toEqual(['43 studies', '12 not yet opened here', false, undefined]);
  expect(says({ found: 1, unopened: 0 })).toEqual(['1 study', 'All opened here', false, undefined]);
  expect(says({ unopenedOnly: true })).toEqual(['12 not yet opened here', 'Of 43 studies', false, undefined]);
  expect(says({ unopenedOnly: true, unopened: 0 })).toEqual(['Nothing left unopened here', 'Of 43 studies.', false, 'all']);
  expect(says({ found: 200, limited: true })).toEqual(['200 studies shown', 'There may be more, and newer ones may be missing. Narrow the dates or the search.', true, undefined]);
  expect(says({ found: 7, failed: ['accession'] })).toEqual(['7 studies', 'The search by accession failed. A study may be missing.', true, 'again']);
  expect(says({ found: 0, unopened: 0, failed: ['name'] })[2]).toBe(true);
  expect(says({ found: 0, unopened: 0, asked: '“Smith”, 7 days' })).toEqual(['No studies found', 'For “Smith”, 7 days.', false, 'clear']);
  expect(says({ found: 0, unopened: 0 })[0]).toBe('No studies yet');
});

test('a search under way or a failure is never a number', () => {
  expect(headline({ ...base, searching: true }).first).toBe('Searching');
  expect(headline({ ...base, error: 'no answer within 15 seconds' })).toMatchObject({ first: 'The archive did not answer', second: 'no answer within 15 seconds', warn: true, action: 'again' });
});

test('a blank name or date is last either way, and the order never changes by itself', () => {
  const study = (uid: string, patientName: string, date: string, time = '') => ({ studyInstanceUid: uid, patientName, date, time, modalities: 'CT' }) as any;
  const all = [study('1', '', '20260101'), study('2', 'Berg', ''), study('3', 'Anand', '20260102', '1000'), study('4', 'Anand', '20260102', '0900'), study('5', 'Anand', '20260102', '0900')];
  const order = (by: any) => sortStudies(all, by).map(s => s.studyInstanceUid).join('');
  expect(order('newest')).toBe('34512');
  expect(order('oldest')).toBe('14532');
  expect(order('name')).toBe('34521');
  expect(order('name-down')).toBe('23451');
  expect(sortStudies([...all].reverse(), 'newest').map(s => s.studyInstanceUid).join('')).toBe('34512');
});
