import { expect, test } from '@playwright/test';
import { missingSeries } from '../../extensions/leniewer-core/src/errors/studyOutcome';
import {
  detailsDiffer,
  displayName,
  emptySlotText,
  holdsTwoPeople,
  isSamePatient,
  matchOpen,
  matchStudies,
  nameTwoPeople,
  openLabel,
  peopleOf,
  rankPriors,
  reasonText,
  recordsOf,
  relationText,
  savedAs,
  savedTags,
  savingCheck,
  seriesRecord,
  strangeSeries,
  Study,
  StudyMatch,
  studyOrder,
  StudyRelation,
  uncheckedText,
  whoText,
} from '../../extensions/leniewer-core/src/worklist/patientMatch';

/** docs/features/patient-match-and-order.md: the decision table, a test for each row. */
const reading: Study = { mrn: 'A1', name: 'One^Ann', birthDate: '19700101', sex: 'F', date: '20260601', time: '100000' };
const older: Study = { ...reading, date: '20260101' };

type Row = {
  row: string;
  /** Changes to both studies, to the one being read, and to the other. */
  both?: Study;
  current?: Study;
  other?: Study;
  is: StudyRelation;
  says?: string;
};

const ideographic = (s: string) => ({ Ideographic: s });
const rows: Row[] = [
  { row: '1 nothing differs', is: 'prior' },
  { row: '2 spaces, case and empty name parts', other: { mrn: 'A1 ', name: 'ONE^ANN^^' }, is: 'prior' },
  { row: '3 a title', other: { name: 'One^Ann^^Dr' }, is: 'prior' },
  { row: '4 a middle name on one side', other: { name: 'One^Ann^Mary' }, is: 'prior' },
  { row: '5 an accent', other: { name: 'Oné^Ann' }, is: 'prior' },
  { row: '6 an issuer on one side', other: { issuer: 'North' }, is: 'prior' },
  { row: '7 no birth date in both', both: { birthDate: '' }, is: 'prior', says: 'No birth date to check' },
  { row: '8 no birth date in both, issuer on one side', both: { birthDate: '' }, other: { issuer: 'North' }, is: 'unconfirmed', says: 'ID issuer missing in one study' },
  { row: '9 birth date on one side', other: { birthDate: '' }, is: 'unconfirmed', says: 'Check before comparing: birth date missing in one study' },
  { row: '10 another birth date', other: { birthDate: '19700110' }, is: 'unconfirmed', says: 'different birth date' },
  { row: '11 a new surname', other: { name: 'Two^Ann' }, is: 'unconfirmed', says: 'different name' },
  { row: '12 M against F', other: { sex: 'M' }, is: 'unconfirmed', says: 'different sex' },
  { row: '13 sex O', other: { sex: 'O' }, is: 'prior' },
  { row: '13 sex blank', other: { sex: '' }, is: 'prior' },
  { row: '14 ID in another case', other: { mrn: 'a1' }, is: 'unconfirmed' },
  { row: '15 a suffix', other: { name: 'One^Ann^^^Jr' }, is: 'unconfirmed', says: 'different name suffix' },
  { row: '16 two middle names', current: { name: 'One^Ann^Mary' }, other: { name: 'One^Ann^Rose' }, is: 'unconfirmed', says: 'different middle name' },
  { row: '17 another ID', other: { mrn: 'B2' }, is: 'unconfirmed', says: 'different ID' },
  { row: '18 another ID and name', other: { mrn: 'B2', name: 'Two^Bob' }, is: 'different', says: 'different ID, different name' },
  { row: '19 another ID and birth date', other: { mrn: 'B2', birthDate: '19800101' }, is: 'different' },
  { row: '20 another name and birth date', other: { name: 'Two^Bob', birthDate: '19800101' }, is: 'different' },
  { row: '21 two issuers', current: { issuer: 'North' }, other: { issuer: 'South' }, is: 'unconfirmed', says: 'different ID issuer' },
  { row: '22 two issuers and another name', current: { issuer: 'North' }, other: { issuer: 'South', name: 'Two^Bob' }, is: 'different' },
  { row: '23 two unknown people, F and M', both: { mrn: 'UNKNOWN', name: 'Unknown^Unknown', birthDate: '' }, other: { sex: 'M' }, is: 'unconfirmed', says: 'placeholder ID, placeholder name' },
  { row: '24 ID UNKNOWN in both', both: { mrn: 'UNKNOWN' }, is: 'unconfirmed', says: 'placeholder ID' },
  { row: '25 only an ideographic name', both: { name: ideographic('山田^太郎') }, is: 'prior' },
  { row: '26 ideographic against alphabetic', current: { name: ideographic('山田^太郎') }, is: 'unconfirmed', says: 'names in different scripts' },
  { row: '27 same alphabetic, other ideographic', current: { name: 'Yamada^Taro=山田^太郎' }, other: { name: 'Yamada^Taro=山田^次郎' }, is: 'unconfirmed', says: 'different name' },
  { row: '28 made later', other: { date: '20261201' }, is: 'newer' },
  { row: '29 same date, 08:00', other: { date: '20260601', time: '080000' }, is: 'prior' },
  { row: '29 same date, 12:00', other: { date: '20260601', time: '120000' }, is: 'newer' },
  { row: '30 same date, no time', other: { date: '20260601', time: '' }, is: 'same-day' },
  { row: '30 same date and time', other: { date: '20260601' }, is: 'same-day' },
  { row: '31 no date on the other', other: { date: '' }, is: 'undated' },
  { row: '31 no date on the one being read', current: { date: '' }, is: 'undated' },
  { row: '32 birth date on one side, made later', other: { birthDate: '', date: '20261201' }, is: 'unconfirmed' },
];

for (const { row, both, current, other, is, says } of rows) {
  test(`table row ${row}: ${is}`, () => {
    const a = { ...reading, ...both, ...current };
    const b = { ...older, ...both, ...other };
    const match = matchStudies(a, b);
    expect(match.relation).toBe(is);
    if (says) expect(reasonText(match)).toContain(says);
    else if (['prior', 'newer', 'same-day', 'undated'].includes(is)) expect(reasonText(match)).toBeUndefined();
    // Whether it is the same patient does not depend on which study is asked about first.
    const back = matchStudies(b, a).relation;
    expect(isSamePatient(b, a)).toBe(isSamePatient(a, b));
    const mirrored: Partial<Record<StudyRelation, StudyRelation>> = { prior: 'newer', newer: 'prior' };
    expect(back).toBe(mirrored[is] ?? is);
  });
}

const relation = (a: Study, b: Study = a) => matchStudies({ ...reading, ...a }, { ...older, ...b }).relation;

test('placeholder IDs are no ID', () => {
  for (const mrn of ['0000', 'XXX', 'unknown', 'Unidentified', 'ANON', 'anonymous', 'NONE', 'NA', 'N/A', 'null', 'TEST', 'temp', '123456', ' ', '', '0', '0-0-0', 'UN-KNOWN', '123-456', 'N.A.', '---', '???', 'x x x']) {
    expect(relation({ mrn }), mrn).toBe('unconfirmed');
  }
  for (const mrn of ['1234567', '0001', 'TEST-7', '7', 'A']) expect(relation({ mrn }), mrn).toBe('prior');
});

test('placeholder names are no name', () => {
  for (const name of ['Unknown^Male 3', 'Doe^John', 'DOE^JANE', 'John Doe', 'Patient^Name', 'No^Name', 'Female', 'Test^Patient', 'XXX^XXX', 'N/A', 'Doe^John^^Mr']) {
    expect(relation({ name }), name).toBe('unconfirmed');
  }
  for (const name of ['Doe^Mary', 'Doe^John^Edward', 'Noble^Ann', 'Male^Ann']) expect(relation({ name }), name).toBe('prior');
  // Placeholders do not contradict a real name either.
  expect(relation({ name: 'Unknown^Unknown' }, { mrn: 'B2' })).toBe('unconfirmed');
});

test('a birth date that cannot be one is no birth date', () => {
  for (const birthDate of ['19000101', '00010101', '11111111', '1900-01-01', '19700231', '20270101', 'abc']) {
    expect(relation({}, { birthDate }), birthDate).toBe('unconfirmed');
  }
  // Later than its own study.
  expect(relation({ birthDate: '20260301' })).toBe('unconfirmed');
  expect(relation({ birthDate: '20260101' })).toBe('prior'); // born on the day of the study
});

test('names: width, punctuation and Latin accents do not count, marks of other scripts do', () => {
  expect(relation({ name: "O'Neil^Mary Ann" }, { name: 'ONEIL^MARY-ANN' })).toBe('prior');
  expect(relation({ name: 'Łoś^Øyvind' }, { name: 'LOS^OYVIND' })).toBe('prior');
  expect(relation({ name: '=ﾔﾏﾀﾞ^ﾀﾛｳ' }, { name: '=ヤマダ^タロウ' })).toBe('prior');
  expect(relation({ name: '=ハト^タロウ' }, { name: '=バト^タロウ' })).toBe('unconfirmed');
  expect(relation({ name: 'Müller^Ann' }, { name: 'Mueller^Ann' })).toBe('unconfirmed');
});

test('names are read in every shape the engine and the archive send', () => {
  expect(relation({ name: [{ Alphabetic: 'One^Ann' }] })).toBe('prior');
  expect(relation({ name: { Alphabetic: 'One^Ann', Ideographic: '' } })).toBe('prior');
  expect(displayName([{ Alphabetic: '', Ideographic: '山田^太郎' }])).toBe('山田, 太郎');
  expect(displayName('^^^^=^=やまだ^たろう')).toBe('やまだ, たろう');
  expect(displayName('One^Ann^Mary')).toBe('One, Ann Mary');
  expect(displayName({ Alphabetic: '^' })).toBe('');
  expect(displayName(undefined)).toBe('');
});

test('study time counts only as far as both studies give it', () => {
  const at = (time: string, other: string) => matchStudies({ ...reading, time }, { ...reading, time: other }).relation;
  expect(at('10', '103000')).toBe('same-day');
  expect(at('1030', '102959')).toBe('prior');
  expect(at('100000.5', '100000.4')).toBe('prior');
  expect(at('100000', '10:00:00')).toBe('same-day');
  expect(at('100000', '9900')).toBe('same-day'); // not a time
});

test('the gap is rounded down, in days, then months, then years', () => {
  const gap = (from: string, to: string) => relationText(matchStudies({ ...reading, date: to }, { ...reading, date: from }));
  expect(gap('20260527', '20260601')).toBe('Prior · 5 days earlier');
  expect(gap('20260531', '20260601')).toBe('Prior · 1 day earlier');
  expect(gap('20260403', '20260601')).toBe('Prior · 59 days earlier');
  expect(gap('20260402', '20260601')).toBe('Prior · 1 mo earlier');
  expect(gap('20240602', '20260601')).toBe('Prior · 23 mo earlier');
  expect(gap('20240601', '20260601')).toBe('Prior · 2 y earlier');
  expect(gap('20261201', '20260601')).toBe('Newer · 6 mo later');
  expect(relationText(matchStudies(reading, { ...reading, time: '080000' }))).toBe('Prior · same day, 2 h earlier');
  expect(relationText(matchStudies(reading, { ...older, birthDate: '' }))).toBe('Patient not confirmed');
});

// ---------- Studies as the engine holds them ----------

const image = (over: object = {}) => ({
  PatientID: 'A1', PatientName: [{ Alphabetic: 'One^Ann' }], PatientBirthDate: '19700101', PatientSex: 'F',
  StudyDate: '20260601', StudyTime: '100000', Modality: 'CT', ...over,
});
/** The engine's shape: series carry instances, the study itself only its UID and modalities. */
const study = (uid: string, ...series: (object | undefined)[]) => ({
  StudyInstanceUID: uid,
  ModalitiesInStudy: [],
  series: series.map((over, i) => ({ SeriesInstanceUID: `${uid}.${i}`, instances: over ? [image({ SeriesInstanceUID: `${uid}.${i}`, ...over })] : [] })),
});
const current = study('1', {});

test('protocols: a study whose first series is still empty is placed by the first that has an image', () => {
  const prior = study('2', undefined, { StudyDate: '20260101' });
  const all = [study('1', undefined, {}), prior];
  expect(all.map(s => studyOrder(s, all))).toEqual([0, 1]);
  // Nothing has come of it yet: not known, so not hung.
  const none = [current, study('2', undefined, undefined)];
  expect(studyOrder(none[1], none)).toBe(-1);
});

test('protocols: the current study keeps its place, and only priors get one', () => {
  const all = [
    current,
    study('2', { StudyDate: '20261201' }),
    study('3', { StudyDate: '20260601' }),
    study('4', { StudyDate: '' }),
    study('5', { PatientBirthDate: '', StudyDate: '20260101' }),
    study('6', { PatientID: 'B2', PatientName: 'Two^Bob', StudyDate: '20260101' }),
    study('7', { StudyDate: '20260101' }),
  ];
  expect(all.map(s => studyOrder(s, all))).toEqual([0, -1, -1, -1, -1, -1, 1]);
  // The study being read did not come: nothing is compared with nothing.
  const without = [{ StudyInstanceUID: '1', series: [] }, all[6]];
  expect(without.map(s => studyOrder(s, without))).toEqual([0, -1]);
});

test('protocols: the newest prior sharing a modality comes first, whatever the order of the address', () => {
  const oldCt = study('2', { StudyDate: '20250101' });
  const newCt = study('3', { StudyDate: '20260101' });
  const mr = study('4', { StudyDate: '20260501', Modality: 'MR' });
  for (const others of [[oldCt, newCt, mr], [mr, newCt, oldCt], [newCt, mr, oldCt]]) {
    const all = [current, ...others];
    expect([newCt, oldCt, mr].map(s => studyOrder(s, all))).toEqual([1, 2, 3]);
  }
});

test('a prior is chosen by image modality, not by key images or reports', () => {
  const priors = [
    { ...older, date: '20260501', modalities: 'MR\\KO\\SR' },
    { ...older, date: '20250101', modalities: 'CT' },
  ];
  const all = (cur: Study) => rankPriors(cur, priors, () => 'prior').map(p => p.date);
  expect(all({ ...reading, modalities: 'CT\\KO' })).toEqual(['20250101', '20260501']);
  expect(all({ ...reading, modalities: 'US\\SR' })).toEqual(['20260501', '20250101']);
  expect(rankPriors(reading, priors, () => 'unconfirmed')).toEqual([]);
});

test('a series that contradicts the first ones makes the answer stricter', () => {
  const at = (...series: object[]) => matchOpen('1', current, study('2', ...series)).relation;
  const prior = { StudyDate: '20260101' };
  expect(at(prior)).toBe('prior');
  expect(at(prior, { ...prior, PatientSex: 'M' })).toBe('unconfirmed');
  expect(at(prior, { ...prior, PatientID: 'B2', PatientBirthDate: '19800101' })).toBe('different');
  expect(at(prior, { StudyDate: '20261201' })).toBe('undated');
  // What one series leaves out is not a contradiction.
  expect(at(prior, { ...prior, PatientBirthDate: '' })).toBe('prior');
  // And so when it is the study being read that contradicts itself.
  expect(matchOpen('1', study('1', {}, { PatientSex: 'M' }), study('2', prior)).relation).toBe('unconfirmed');
});

// ---------- One study, two people ----------

const bob = { PatientName: 'Two^Bob', PatientBirthDate: '19800101' };
const say = (m: StudyMatch) => `${reasonText(m)} (${whoText(m, d => d)})`;

test('two people in one study: found, marked with the reason, and never a prior', () => {
  const mixed = study('2', { StudyDate: '20260101', SeriesNumber: 1 }, { ...bob, StudyDate: '20260101', SeriesNumber: 2 });
  expect(holdsTwoPeople(recordsOf(mixed))).toBe(true);
  const marks = strangeSeries(mixed);
  expect([...marks.keys()]).toEqual(['2.1']);
  expect(marks.get('2.1')!.relation).toBe('different');
  expect(say(marks.get('2.1')!)).toBe('Check before comparing: different name, different birth date (Two, Bob, 19800101)');
  expect(peopleOf(mixed).map(p => displayName(p.name))).toEqual(['One, Ann', 'Two, Bob']);

  expect(matchOpen('1', current, mixed).relation).toBe('different');
  expect(studyOrder(mixed, [current, mixed])).toBe(-1);
  // And nothing is a prior of it.
  const older = study('3', { StudyDate: '20250101' });
  const match = matchOpen('2', mixed, older);
  expect(match.relation).toBe('different');
  expect(say(match)).toContain('more than one patient in the current study');
  expect(say(match)).toContain('the current study also holds Two, Bob, 19800101');
  expect(studyOrder(older, [mixed, older])).toBe(-1);
});

test('one identifier that contradicts is a difference in details, not a second person', () => {
  const cases: [string, object, object, string][] = [
    ['ID with zeros in front', { PatientID: '12345' }, { PatientID: '0012345' }, 'different ID'],
    ['a changed surname', {}, { PatientName: 'Two^Ann' }, 'different name'],
    ['name in the wrong part', { PatientName: 'Smith^Ann' }, { PatientName: 'Smith Ann' }, 'different name'],
    ['birth date', {}, { PatientBirthDate: '19700110' }, 'different birth date'],
    ['two issuers', { IssuerOfPatientID: 'North' }, { IssuerOfPatientID: 'South' }, 'different ID issuer'],
    ['M against F', {}, { PatientSex: 'M' }, 'different sex'],
    // The first series cannot be compared; the other two can.
    ['first series all placeholders', { PatientID: 'UNKNOWN', PatientName: 'Unknown', PatientBirthDate: '19000101' }, { PatientName: 'Two^Ann' }, 'different name'],
  ];
  for (const [what, a, b, reason] of cases) {
    const series = what.startsWith('first') ? [a, {}, b] : [a, b];
    for (const order of [series, [...series].reverse()]) {
      const one = study('1', ...order);
      expect(holdsTwoPeople(recordsOf(one)), what).toBe(false);
      expect(detailsDiffer(recordsOf(one)), what).toBe(true);
      expect(peopleOf(one), what).toHaveLength(1);
      const marks = [...strangeSeries(one).values()];
      expect(marks, what).toHaveLength(1);
      expect(marks[0].reasons, what).toContain(reason);
      expect(savingCheck(one, d => d).versions, what).toHaveLength(2);
    }
  }
});

test('what could only not be checked within one study is nothing to say', () => {
  const cases: [string, object, object][] = [
    ['M against Marie', { PatientName: 'Smith^Ann^M' }, { PatientName: 'Smith^Ann^Marie' }],
    ['a middle name in one series', { PatientName: 'Smith^Ann' }, { PatientName: 'Smith^Ann^Marie' }],
    ['a suffix', {}, { PatientName: 'One^Ann^^^Jr' }],
    ['placeholder birth date', {}, { PatientBirthDate: '19000101' }],
    ['placeholder ID', {}, { PatientID: 'UNKNOWN' }],
    ['placeholder name', {}, { PatientName: 'Unknown^Female' }],
    ['blanks', {}, { PatientName: '', PatientBirthDate: '', PatientID: '' }],
    ['unreadable character', { PatientName: 'Müller^Ann' }, { PatientName: 'M?ller^Ann' }],
    ['the same placeholders', { PatientID: 'UNKNOWN' }, { PatientID: 'UNKNOWN', StudyTime: '110000' }],
    ['upper case', { PatientID: '', PatientName: 'ONE^ANN' }, { PatientID: '', PatientName: 'One^Ann^^' }],
    ['another study date', {}, { StudyDate: '20260602' }],
    ['sex O', {}, { PatientSex: 'O' }],
  ];
  for (const [what, a, b] of cases) {
    for (const one of [study('1', a, b), study('1', b, a)]) {
      expect(holdsTwoPeople(recordsOf(one)), what).toBe(false);
      expect(detailsDiffer(recordsOf(one)), what).toBe(false);
      expect(strangeSeries(one).size, what).toBe(0);
      expect(savingCheck(one, d => d), what).toEqual({ twoPeople: false, versions: [] });
    }
  }
  // A placeholder in one series does not stand in the way of a prior.
  expect(matchOpen('1', current, study('2', { StudyDate: '20260101' }, { StudyDate: '20260101', PatientBirthDate: '19000101' })).relation).toBe('prior');
});

test('two people are found in any series, also when the first is one detail from both', () => {
  const both = study('1', { PatientBirthDate: '19800101' }, {}, bob);
  expect(holdsTwoPeople(recordsOf(both))).toBe(true);
  expect(detailsDiffer(recordsOf(both))).toBe(false);
  expect(peopleOf(both).map(p => displayName(p.name))).toEqual(['One, Ann', 'Two, Bob']);
  expect(strangeSeries(both).size).toBeGreaterThan(0);
  expect(savingCheck(both, d => d)).toEqual({ twoPeople: true, versions: [] });
  const [a, b] = [{}, bob].map((o, i) => seriesRecord(study('1', {}, bob), `1.${i}`)!);
  expect([nameTwoPeople(a, b), nameTwoPeople(b, a), nameTwoPeople(a, a)]).toEqual([true, true, false]);
});

test('what is saved carries each value from the first series that has it', () => {
  const nobody = { PatientName: '', PatientBirthDate: '', PatientID: '', PatientSex: '', AccessionNumber: '', SeriesNumber: 1 };
  const tags = savedTags(study('1', nobody, { AccessionNumber: 'ACC1', SeriesNumber: 2 }));
  expect(displayName(tags.PatientName)).toBe('One, Ann');
  expect(tags).toMatchObject({ PatientID: 'A1', PatientBirthDate: '19700101', PatientSex: 'F', AccessionNumber: 'ACC1', StudyDate: '20260601' });
  // Two versions: the first one is saved, and the question names both.
  const two = study('1', { PatientID: '12345' }, { PatientID: '0012345' });
  expect(savedTags(two).PatientID).toBe('12345');
  expect(savingCheck(two, d => d).versions).toEqual(['One, Ann, 19700101, F, ID 12345', 'different ID: One, Ann, 19700101, F, ID 0012345']);
  // Also when they differ in a group that the header does not show.
  const kanji = study('1', { PatientName: 'Yamada^Taro=山田^太郎' }, { PatientName: 'Yamada^Taro=山田^次郎' });
  expect(savingCheck(kanji, d => d).versions).toEqual(['Yamada, Taro / 山田, 太郎, 19700101, F, ID A1', 'different name in ideographic characters: Yamada, Taro / 山田, 次郎, 19700101, F, ID A1']);
  expect(savedTags(undefined).PatientID).toBeUndefined();
});

test('two versions never read the same', () => {
  const two = study('1', {}, { PatientName: 'One, Ann' });
  expect(savingCheck(two, d => d).versions).toEqual([
    'One, Ann (sent as "One^Ann"), 19700101, F, ID A1',
    'different name: One, Ann (sent as "One, Ann"), 19700101, F, ID A1',
  ]);
  // Not even when the values look alike: a Cyrillic letter, or a date that cannot be laid out.
  const alike = savingCheck(study('1', {}, { PatientName: 'One^\u0410nn' }), d => d).versions;
  expect(alike[1]).toMatch(/^different name: /);
  expect(savingCheck(study('1', {}, { PatientBirthDate: '1980.01.01' }), () => '').versions[1]).toBe('different birth date: One, Ann, 1980.01.01, F, ID A1');
});

test('the ID issuer is saved when it is filled, and only then', () => {
  expect(savedTags(study('1', {}, { IssuerOfPatientID: ' North ' })).IssuerOfPatientID).toBe('North');
  expect(savedTags(study('1', {}, { IssuerOfPatientID: ' ' })).IssuerOfPatientID).toBeUndefined();
});

test('series that were not checked are said, and the details to be saved', () => {
  expect(uncheckedText({ failed: 0, loading: 0 })).toEqual([]);
  expect(uncheckedText({ failed: 1, loading: 2 })).toEqual([
    '1 series could not be loaded, so it was not checked.',
    '2 series are still loading, so they were not checked.',
  ]);
  expect(savedAs(study('1', { PatientName: '' }, {}), d => d)).toBe('One, Ann, 19700101, F, ID A1');
  expect(savedAs(undefined, d => d)).toBe('No name');
});

test('what a series left out is never shown as its own', () => {
  const mixed = study('1', {}, { PatientName: 'Two^Bob', PatientBirthDate: '', PatientID: 'B2' });
  expect(whoText([...strangeSeries(mixed).values()][0], d => d)).toBe('Two, Bob, ID B2');
  expect(peopleOf(mixed)[1].birthDate).toBe('');
  // With one person, a value counts wherever it was sent.
  const [person] = peopleOf(study('1', { PatientName: '', PatientBirthDate: '' }, {}));
  expect([displayName(person.name), person.birthDate]).toEqual(['One, Ann', '19700101']);
});

test('the reason names the value that differs', () => {
  const of = (a: Study, b: Study) => say(matchStudies({ ...reading, ...a }, { ...older, ...b }));
  expect(of({ name: 'Yamada^Taro=山田^太郎' }, { name: 'Yamada^Taro=山田^次郎' })).toBe('Check before comparing: different name in ideographic characters (山田, 次郎, 19700101)');
  expect(of({}, { mrn: 'B2', sex: 'M' })).toBe('Check before comparing: different ID, different sex (One, Ann, 19700101, ID B2, sex M)');
  expect(of({ issuer: 'North' }, { issuer: 'South' })).toContain('ID issuer South');
  expect(of({}, { name: 'One^Ann^^^Jr' })).toContain('different name suffix (One, Ann Jr');
  // Another series of the other study.
  const prior = { StudyDate: '20260101' };
  expect(say(matchOpen('1', current, study('2', prior, { ...prior, ...bob })))).toContain('(Two, Bob, 19800101)');
});

test('characters that were lost or are private do not make two names one', () => {
  const lost = 'unreadable character in the name';
  for (const [a, b, says] of [
    ['One^An\uE001', 'One^An\uE002', 'different name'],
    ['One^An\uE001', 'One^An', 'different name'],
    ['One^An\uFFFD', 'One^An', lost],
    ['One^An?', 'One^Ann', lost],
    ['=山?^太郎', '=山田^太郎', lost],
    ['Yamada^Taro=??^??', 'Yamada^Taro=山田^太郎', lost],
    ['???^???', '???^???', 'placeholder name'],
  ]) {
    const match = matchStudies({ ...reading, name: a }, { ...older, name: b });
    expect(match.relation, `${a} ${b}`).toBe('unconfirmed');
    expect(reasonText(match)).toContain(says);
  }
  for (const name of ['One^A?n', 'One^An\uFFFD', 'One^An\uE001']) expect(relation({ name }), name).toBe('prior');
  // It could have been the same letter: no second contradiction.
  expect(relation({ name: 'One^A?n' }, { name: 'One^Ann', mrn: 'B2' })).toBe('unconfirmed');
  expect(relation({ name: 'One^A?n' }, { name: 'Two^Ann', mrn: 'B2' })).toBe('different');
  // Readable characters are shown first.
  expect(displayName('???^???=山田^太郎')).toBe('山田, 太郎');
});

test('without a current study in the address the relation is not known', () => {
  expect(matchOpen(undefined, undefined, current).relation).toBe('unknown');
});

// ---------- Words ----------

test('an empty slot gives the first reason that fits', () => {
  const say = (o: Partial<Parameters<typeof emptySlotText>[0]>) => emptySlotText({ open: ['current'], listed: [], archive: 'done', ...o });
  expect(say({ view: 'R CC', open: ['current', 'prior'] })).toBe('No prior R CC');
  expect(say({ open: ['current', 'prior'], archive: 'failed' })).toBe('No matching series in prior');
  expect(say({ listed: ['prior', 'unconfirmed'] })).toBe('Prior not opened');
  expect(say({ listed: ['newer', 'unconfirmed'] })).toBe('Possible prior: patient not confirmed');
  expect(say({ open: ['current', 'newer'] })).toBe('No earlier study: newer study in series list');
  expect(say({ listed: ['same-day'] })).toBe('No earlier study: same-day study in series list');
  expect(say({ listed: ['undated'] })).toBe('No earlier study: undated study in series list');
  expect(say({ archive: 'failed' })).toBe('Could not check for priors');
  expect(say({ archive: 'searching' })).toBe('Looking for priors');
  expect(say({ listed: ['different'] })).toBe('No prior found');
  expect(say({})).toBe('No prior found');
  expect(say({ mixed: true, open: ['current', 'different'] })).toBe('No prior shown: more than one patient in this study');
});

test('the button names each kind that is ticked', () => {
  expect(openLabel([])).toBe('Open');
  expect(openLabel(['prior'])).toBe('Open with 1 prior');
  expect(openLabel(['unconfirmed', 'prior'])).toBe('Open with 1 prior and 1 not confirmed');
  expect(openLabel(['prior', 'prior', 'newer', 'different'])).toBe('Open with 2 priors, 1 newer and 1 different patient');
});

test('series that are still loading count as not here', () => {
  const load = { listed: true, series: 5, settled: 2, failedSeries: ['a'], failed: false } as any;
  expect(missingSeries(load)).toEqual({ failed: 1, loading: 3 });
  expect(missingSeries({ ...load, settled: 5, failedSeries: [] })).toEqual({ failed: 0, loading: 0 });
  expect(missingSeries({ ...load, listed: false, failedSeries: [] }).loading).toBeGreaterThan(0);
  expect(missingSeries({ ...load, failed: true, failedSeries: [] }).failed).toBeGreaterThan(0);
  expect(missingSeries(undefined)).toEqual({ failed: 0, loading: 0 });
});
