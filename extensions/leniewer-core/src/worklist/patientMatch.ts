/**
 * The one rule for "same patient?" and "which came first?"
 * (docs/features/patient-match-and-order.md). Worklist, pane tags, header,
 * series list, hanging protocols, empty slots, findings and load messages all
 * ask here. Pure: no engine, no browser, so that every row of the decision
 * table is a unit test.
 */

/** What the rule reads from a study, whether from its images or the archive's list. */
export type Study = {
  mrn?: string;
  issuer?: string;
  /** A DICOM person name, with all the groups that were sent. */
  name?: unknown;
  birthDate?: string;
  sex?: string;
  date?: string;
  time?: string;
  modalities?: string;
  /** What this series itself sent, when blanks above were filled from the study's other series. */
  sent?: Study;
};

/** `unknown`: the study being read is not open, so there is nothing to compare with. */
export type StudyRelation =
  | 'current'
  | 'prior'
  | 'newer'
  | 'same-day'
  | 'undated'
  | 'unconfirmed'
  | 'different'
  | 'unknown';

export type StudyMatch = {
  relation: StudyRelation;
  /** Why the patient is not confirmed, or is different. */
  reasons: string[];
  /** Confirmed, but not everything could be checked. */
  note?: string;
  /** "5 days earlier"; only for a prior or newer study. */
  gap?: string;
  /** The person that does not match, with the values that differ. */
  who?: Who;
};

export type Who = {
  name: string;
  birthDate?: string;
  /** "ID B2", "sex M": only those that differ. */
  also: string[];
  /** It is another series of the study being read that differs. */
  inCurrent?: boolean;
};

export const RELATION_LABEL: Record<StudyRelation, string> = {
  current: 'Current',
  prior: 'Prior',
  newer: 'Newer',
  'same-day': 'Same day',
  undated: 'Order not known',
  unconfirmed: 'Patient not confirmed',
  different: 'Different patient',
  unknown: 'Not the current study',
};

/** The patient has to be checked before comparing: shown as a warning, with the reasons. */
export const needsCheck = (r?: StudyRelation) => r === 'unconfirmed' || r === 'different';

// ---------- Placeholders ----------

const PLACEHOLDER_IDS = new Set(
  'UNKNOWN UNIDENTIFIED ANON ANONYMOUS NONE NA NULL TEST TEMP 123456'.split(' ')
);
const PLACEHOLDER_WORDS = new Set(['PATIENT', 'NAME', 'NO', 'MALE', 'FEMALE']);

const text = (v: unknown): string => String((Array.isArray(v) ? v[0] : v) ?? '').trim();
/** Compared without punctuation; nothing left, a single 0 or one repeated character is no ID. */
const isPlaceholderId = (id: string) => {
  const s = id.normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{M}\p{N}\p{Co}]/gu, '');
  return !s || s === '0' || PLACEHOLDER_IDS.has(s) || /^(.)\1+$/u.test(s);
};
/** Fillers that systems write when nobody entered a birth date. */
const PLACEHOLDER_BIRTH_DATES = new Set(['19000101', '00010101', '11111111']);

// ---------- Names ----------

const GROUPS = ['Alphabetic', 'Ideographic', 'Phonetic'] as const;

/** The three groups of a person name, in any of the shapes the engine hands out. */
function nameGroups(pn: unknown): string[] {
  const v: any = Array.isArray(pn) ? pn[0] : pn;
  if (v === undefined || v === null) return ['', '', ''];
  if (typeof v === 'string' || v instanceof String) {
    const parts = String(v).split('=');
    return GROUPS.map((_, i) => parts[i] ?? '');
  }
  return GROUPS.map(g => text(v[g]));
}

/** Upper case, one width, no accents on Latin letters. Marks of other scripts stay. */
const fold = (s: string) =>
  s
    .normalize('NFKC')
    .toUpperCase()
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .replace(/[ŁØĐ]/g, c => ({ Ł: 'L', Ø: 'O', Đ: 'D' })[c]!)
    .normalize('NFC');
/**
 * Private-use characters stay: hospitals write rare names with them. So do the
 * marks left where a character could not be read ("?" and U+FFFD).
 */
const squeeze = (s: string) => s.replace(/[^\p{L}\p{M}\p{N}\p{Co}\uFFFD?]/gu, '');
const UNREADABLE = /[?\uFFFD]/;
const hasLetters = (s: string) => /[\p{L}\p{N}\p{Co}]/u.test(s);

type Name = { family: string; given: string; middle: string; suffix: string };

function isPlaceholderName(folded: string): boolean {
  if (!hasLetters(folded) || /UNKNOWN|UNIDENTIFIED|ANONYMOUS/.test(folded)) return true;
  // Family, given and middle: a title or suffix does not make a name.
  const words = folded
    .split('^')
    .slice(0, 3)
    .flatMap(part => part.split(/[\s,._-]+/))
    .map(squeeze)
    .filter(Boolean);
  if (words.length === 2 && words.includes('DOE') && (words.includes('JOHN') || words.includes('JANE'))) return true;
  return words.length > 0 && words.every(w => PLACEHOLDER_WORDS.has(w) || isPlaceholderId(w));
}

/** One name group, or undefined when it is blank or a placeholder. */
function parseGroup(group: string): Name | undefined {
  const folded = fold(group);
  if (isPlaceholderName(folded)) return undefined;
  const [family = '', given = '', middle = '', , suffix = ''] = folded.split('^').map(squeeze);
  return family || given || middle ? { family, given, middle, suffix } : undefined;
}

/** Rule 12: the first group that is filled, as shown to the reader; '' when all are blank. */
export function displayName(pn: unknown): string {
  const groups = nameGroups(pn);
  return groupText(groups.find(hasLetters) ?? groups.find(g => squeeze(g)));
}

/** The name groups that displayName leaves out: the same name in another script. */
export const otherNames = (pn: unknown): string[] =>
  nameGroups(pn)
    .map(groupText)
    .filter(n => n && hasLetters(n) && n !== displayName(pn));

function groupText(group?: string): string {
  if (!group) return '';
  const [family, ...rest] = group.split('^').map(p => p.trim());
  return [family, rest.filter(Boolean).join(' ')].filter(Boolean).join(', ');
}

export const NO_NAME = 'No name';

// ---------- Dates and times ----------

/** YYYYMMDD of a date that exists, else ''. */
function realDate(v: unknown): string {
  const m = /^(\d{4})[.-]?(\d{2})[.-]?(\d{2})$/.exec(text(v));
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  d.setUTCFullYear(+m[1]);
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? m[1] + m[2] + m[3] : '';
}

/** The digits of a time that exists, as precise as it was given, else ''. */
function realTime(v: unknown): string {
  const m = /^(\d{2})(?::?(\d{2})(?::?(\d{2})(?:\.(\d{1,6}))?)?)?$/.exec(text(v));
  if (!m || +m[1] > 23 || +(m[2] ?? 0) > 59 || +(m[3] ?? 0) > 60) return '';
  return m.slice(1).join('');
}

function birthDateOf(s: Study): string {
  const born = realDate(s.birthDate);
  const made = realDate(s.date);
  return PLACEHOLDER_BIRTH_DATES.has(born) || (made && born > made) ? '' : born;
}

// ---------- The three identifiers ----------

type Verdict = { is: 'agrees' | 'contradicts' | 'unchecked'; reasons: string[] };
const agrees: Verdict = { is: 'agrees', reasons: [] };
const contradicts = (...reasons: string[]): Verdict => ({ is: 'contradicts', reasons });
const unchecked = (...reasons: string[]): Verdict => ({ is: 'unchecked', reasons });

/** Says which side a value is missing on. */
const missing = (what: string, a: boolean, b: boolean) => `${what} missing in ${a && b ? 'both studies' : 'one study'}`;

const issuerOf = (s: Study) => text(s.issuer).toUpperCase();

function compareIds(a: Study, b: Study): Verdict {
  const [x, y] = [text(a.mrn), text(b.mrn)];
  if (!x || !y) return unchecked(missing('patient ID', !x, !y));
  if (isPlaceholderId(x) || isPlaceholderId(y)) return unchecked('placeholder ID');
  const [i, j] = [issuerOf(a), issuerOf(b)];
  const reasons = [
    ...(x.toUpperCase() !== y.toUpperCase() ? ['different ID'] : []),
    ...(i && j && i !== j ? ['different ID issuer'] : []),
  ];
  if (reasons.length) return contradicts(...reasons);
  return x === y ? agrees : unchecked('ID differs in upper and lower case');
}

const GROUP_NAME = ['', ' in ideographic characters', ' in phonetic characters'];
const readable = (part: string) => !UNREADABLE.test(part);

/** `group`: the name group that differs, for the words beside the reason. */
function compareNames(a: Study, b: Study): Verdict & { group?: number } {
  const [raw, other] = [nameGroups(a.name), nameGroups(b.name)];
  const pairs = raw.map((g, i) => [parseGroup(g), parseGroup(other[i])] as const);
  // A character that was lost could have been any: only the very same text may still agree.
  const lost = raw.findIndex((g, i) => {
    const [x, y] = [g, other[i]].map(v => fold(v).split('^').map(squeeze).join('^').replace(/\^+$/, ''));
    return !!x && !!y && x !== y && !(readable(x) && readable(y));
  });
  const differs = pairs.findIndex(
    ([p, q]) => p && q && (['family', 'given'] as const).some(part => p[part] !== q[part] && readable(p[part]) && readable(q[part]))
  );
  if (differs >= 0) return { ...contradicts(`different name${GROUP_NAME[differs]}`), group: differs };
  if (lost >= 0) return { ...unchecked(`unreadable character in the name${GROUP_NAME[lost]}`), group: lost };

  const shared = pairs.filter((p): p is readonly [Name, Name] => !!p[0] && !!p[1]);
  if (!shared.length) {
    const blank = [raw, other].map(groups => !groups.some(squeeze));
    if (blank[0] || blank[1]) return unchecked(missing('name', blank[0], blank[1]));
    const real = [0, 1].every(side => pairs.some(p => p[side]));
    return unchecked(real ? 'names in different scripts' : 'placeholder name');
  }
  const reasons: string[] = [];
  let group: number | undefined;
  pairs.forEach(([p, q], i) => {
    if (!p || !q) return;
    const found = [
      ...(p.middle && q.middle && p.middle !== q.middle ? ['different middle name'] : []),
      ...(p.suffix !== q.suffix ? ['different name suffix'] : []),
    ].filter(why => !reasons.includes(why));
    if (found.length) group ??= i;
    reasons.push(...found);
  });
  return reasons.length ? { ...unchecked(...reasons), group } : agrees;
}

function compareBirthDates(a: Study, b: Study): Verdict {
  const [x, y] = [birthDateOf(a), birthDateOf(b)];
  if (x && y) return x === y ? agrees : contradicts('different birth date');
  const filled = [!!text(a.birthDate), !!text(b.birthDate)];
  // Something was sent, but it is not a birth date.
  if ((filled[0] && !x) || (filled[1] && !y)) return unchecked('placeholder or impossible birth date');
  return unchecked(missing('birth date', !x, !y));
}

// ---------- Which came first ----------

const DAY_MS = 86_400_000;
const utc = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8));
const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** Days under 60, then whole months under 24, then whole years, rounded down. */
function dateGap(from: string, to: string): string {
  const days = Math.round((utc(to) - utc(from)) / DAY_MS);
  if (days < 60) return plural(days, 'day');
  const [y, m, d] = [from, to].map(s => [+s.slice(0, 4), +s.slice(4, 6), +s.slice(6, 8)]).reduce((f, t) => t.map((v, i) => v - f[i]));
  const months = y * 12 + m - (d < 0 ? 1 : 0);
  return months < 24 ? `${months} mo` : `${Math.floor(months / 12)} y`;
}

const seconds = (t: string) => +t.slice(0, 2) * 3600 + +(t.slice(2, 4) || 0) * 60 + +(t.slice(4, 6) || 0);
function timeGap(from: string, to: string): string {
  const s = seconds(to) - seconds(from);
  return s >= 3600 ? `${Math.floor(s / 3600)} h` : s >= 60 ? `${Math.floor(s / 60)} min` : 'under 1 min';
}

/** Rule 6: study date, then study time to the precision both share. Nothing else. */
function compareOrder(current: Study, other: Study): Pick<StudyMatch, 'relation' | 'gap'> {
  const [d, e] = [realDate(current.date), realDate(other.date)];
  if (!d || !e) return { relation: 'undated' };
  if (d !== e) return e < d ? { relation: 'prior', gap: `${dateGap(e, d)} earlier` } : { relation: 'newer', gap: `${dateGap(d, e)} later` };
  const [t, u] = [realTime(current.time), realTime(other.time)];
  const shared = Math.min(t.length, u.length);
  const [v, w] = [t.slice(0, shared), u.slice(0, shared)];
  if (v === w) return { relation: 'same-day' };
  return w < v
    ? { relation: 'prior', gap: `same day, ${timeGap(w, v)} earlier` }
    : { relation: 'newer', gap: `same day, ${timeGap(v, w)} later` };
}

// ---------- The rule ----------

/** The other person, by the values that were really sent and that differ. */
function whoIs(a: Study, b: Study, group?: number): Who {
  const said = b.sent ?? b;
  const inGroup = group === undefined ? '' : nameGroups(said.name)[group];
  const other = (label: string, x: unknown, y: unknown) =>
    text(y) && text(x).toUpperCase() !== text(y).toUpperCase() ? [`${label} ${text(y)}`] : [];
  return {
    name: (squeeze(inGroup) && groupText(inGroup)) || displayName(said.name),
    birthDate: text(said.birthDate) || undefined,
    also: [
      // Upper and lower case of an ID count.
      ...(text(b.mrn) && text(a.mrn) !== text(b.mrn) ? [`ID ${text(b.mrn)}`] : []),
      ...(text(a.issuer) ? other('ID issuer', a.issuer, b.issuer) : []),
      ...(text(a.sex) ? other('sex', a.sex, b.sex) : []),
    ],
  };
}

/** The three identifiers and the sex, side by side. */
function compare(a: Study, b: Study) {
  const [id, name, born] = [compareIds(a, b), compareNames(a, b), compareBirthDates(a, b)];
  const [m, n] = [a, b].map(s => text(s.sex).toUpperCase());
  const sexDiffers = (m === 'M' && n === 'F') || (m === 'F' && n === 'M');
  const all = [id, name, born];
  return { id, name, born, all, sexDiffers, contradictions: all.filter(v => v.is === 'contradicts').length };
}

/** What `other` is to `current`. Whether it is the same patient does not depend on which is which. */
export function matchStudies(current: Study, other: Study): StudyMatch {
  const { id, name, born, all, sexDiffers, contradictions } = compare(current, other);
  const reasons = [...all.flatMap(v => v.reasons), ...(sexDiffers ? ['different sex'] : [])];

  const who = whoIs(current, other, name.group);
  if (contradictions >= 2) return { relation: 'different', reasons, who };

  const bothBlank = !birthDateOf(current) && !birthDateOf(other);
  const sameIssuer = issuerOf(current) === issuerOf(other);
  const birthOk = born.is === 'agrees' || (bothBlank && sameIssuer);
  if (id.is === 'agrees' && name.is === 'agrees' && !sexDiffers && birthOk) {
    return { ...compareOrder(current, other), reasons: [], note: bothBlank ? 'No birth date to check' : undefined };
  }
  if (bothBlank && !sameIssuer && id.is === 'agrees') reasons.push('ID issuer missing in one study');
  return { relation: 'unconfirmed', reasons, who };
}

export const isSamePatient = (a: Study, b: Study) => !needsCheck(matchStudies(a, b).relation);

/** "Prior · 5 days earlier" */
export const relationText = (m: StudyMatch) => [RELATION_LABEL[m.relation], m.gap].filter(Boolean).join(' · ');

/** The line under a study that needs checking, or whose check was not complete. */
export const reasonText = (m: StudyMatch): string | undefined =>
  needsCheck(m.relation) ? `Check before comparing: ${m.reasons.join(', ')}` : m.note;

/** The person after the reasons: "Two, Bob, 01-Jan-1980, ID B2". */
export function whoText(m: StudyMatch, formatDate: (d: string) => string): string {
  if (!needsCheck(m.relation) || !m.who) return '';
  const { name, birthDate, also, inCurrent } = m.who;
  const person = [name || NO_NAME, birthDate && formatDate(birthDate), ...also].filter(Boolean).join(', ');
  return inCurrent ? `the current study also holds ${person}` : person;
}

// ---------- Studies as the engine holds them ----------

export const fromInstance = (i: any): Study => ({
  mrn: i?.PatientID,
  issuer: i?.IssuerOfPatientID,
  name: i?.PatientName,
  birthDate: i?.PatientBirthDate,
  sex: i?.PatientSex,
  date: i?.StudyDate,
  time: i?.StudyTime,
});

const FIELDS = ['mrn', 'issuer', 'name', 'birthDate', 'sex', 'date', 'time'] as const;
const filled = (f: (typeof FIELDS)[number], v: unknown) => (f === 'name' ? nameGroups(v).some(squeeze) : text(v) !== '');
/** Filled with something that is not a placeholder. */
const usable = (f: (typeof FIELDS)[number], s: Study) =>
  f === 'mrn' ? !isPlaceholderId(text(s.mrn))
  : f === 'name' ? nameGroups(s.name).some(parseGroup)
  : f === 'birthDate' ? !!birthDateOf(s)
  : filled(f, s[f]);

const before = (x: unknown, y: unknown) => {
  const [m, n] = [x, y].map(v => (v === undefined || v === null || v === '' ? Infinity : Number(v)));
  return m < n ? -1 : m > n ? 1 : 0;
};

/** The first image or object of every series that has one, in the order of the series list. A bare instance stands for its study. */
export const firstInstances = (study: any): any[] =>
  Array.isArray(study?.series)
    ? study.series
        .map((s: any) => s?.instances?.[0])
        .filter(Boolean)
        .sort((a: any, b: any) => before(a.SeriesNumber, b.SeriesNumber))
    : study
      ? [study]
      : [];

/** What each series says of the patient. A value one series leaves out, or fills with a placeholder, is taken from the others. */
function seriesRecords(study: any): { seriesUid?: string; record: Study }[] {
  const instances = firstInstances(study);
  const said = instances.map(fromInstance);
  const common: Study = {};
  for (const f of FIELDS) (common as any)[f] = (said.find(s => usable(f, s)) ?? said.find(s => filled(f, s[f])))?.[f];
  return said.map((s, i) => {
    const record: Study = { ...common, sent: s };
    for (const f of FIELDS) if (usable(f, s)) (record as any)[f] = s[f];
    return { seriesUid: instances[i].SeriesInstanceUID, record };
  });
}

/**
 * What an open study says of its patient. Every series is asked, because one
 * that comes later may contradict the first.
 */
export function recordsOf(study: any): Study[] {
  const distinct = new Map<string, Study>();
  for (const { record } of seriesRecords(study)) {
    const key = JSON.stringify(FIELDS.map(f => (f === 'name' ? nameGroups(record.name) : text(record[f]))));
    if (!distinct.has(key)) distinct.set(key, record);
  }
  return [...distinct.values()];
}

// ---------- One study, two people (rule 14) ----------

/**
 * What two series of one study say against each other: `people` when they name
 * different people, `details` when one identifier (or M against F) contradicts.
 * What could only not be checked is nothing: sharing a study is itself evidence.
 */
function conflict(a: Study, b: Study): 'people' | 'details' | undefined {
  const { contradictions, sexDiffers } = compare(a, b);
  return contradictions >= 2 ? 'people' : contradictions || sexDiffers ? 'details' : undefined;
}

/** What makes such a conflict: "different birth date". */
function contradictionsOf(a: Study, b: Study): string[] {
  const { all, sexDiffers } = compare(a, b);
  return [...all.filter(v => v.is === 'contradicts').flatMap(v => v.reasons), ...(sexDiffers ? ['different sex'] : [])];
}

/** The first two that are in such a conflict. */
function pairIn(records: Study[], kind: 'people' | 'details'): [Study, Study] | undefined {
  for (const [i, a] of records.entries()) {
    const b = records.slice(i + 1).find(r => conflict(a, r) === kind);
    if (b) return [a, b];
  }
  return undefined;
}

/** Whether two series name different people. */
export const nameTwoPeople = (a: Study, b: Study): boolean => conflict(a, b) === 'people';

/** Whether the series of one study name different people. */
export const holdsTwoPeople = (records: Study[]): boolean => !!pairIn(records, 'people');

/** Whether they agree on the person but contradict each other in one detail. */
export const detailsDiffer = (records: Study[]): boolean => !holdsTwoPeople(records) && !!pairIn(records, 'details');

/** What one series says of the patient. */
export const seriesRecord = (study: any, seriesUid: string): Study | undefined =>
  seriesRecords(study).find(s => s.seriesUid === seriesUid)?.record;

/** The series that contradict the first one of their study, or another that agrees with it, with the reason. */
export function strangeSeries(study: any): Map<string, StudyMatch> {
  const strange = new Map<string, StudyMatch>();
  const agreed: Study[] = [];
  for (const { seriesUid, record } of seriesRecords(study)) {
    const against = agreed.find(a => conflict(a, record));
    if (!against) agreed.push(record);
    else if (seriesUid) strange.set(seriesUid, matchStudies(against, record));
  }
  return strange;
}

/** The people one study names, each by the first series that does. */
export function peopleOf(study: any): Study[] {
  const records = seriesRecords(study).map(s => s.record);
  const people: Study[] = [];
  for (const record of records) if (people.every(p => nameTwoPeople(p, record))) people.push(record);
  // With one person, every value counts wherever it was sent; with two, each keeps its own.
  if (people.length > 1) return people.map(p => p.sent!);
  // The first series may be one detail away from each of two others that name different people.
  return pairIn(records, 'people')?.map(p => p.sent!) ?? people.slice(0, 1);
}

// ---------- Saving to the archive (rule 14) ----------

export type SavingCheck = {
  /** Not to be saved at all. */
  twoPeople: boolean;
  /** The versions of the patient's details, the one to be saved first, the others after their reason; empty when they agree. */
  versions: string[];
};

export function savingCheck(study: any, formatDate: (d: string) => string): SavingCheck {
  const records = recordsOf(study);
  if (!detailsDiffer(records)) return { twoPeople: holdsTwoPeople(records), versions: [] };
  const others = records.flatMap((r, i) => {
    const against = records.slice(0, i).find(earlier => conflict(earlier, r));
    return against ? [{ against, r }] : [];
  });
  // Two different names can read the same once laid out: One^Ann and "One, Ann".
  const raw = others.some(({ against, r }) => compareNames(against, r).is === 'contradicts' && allNames(against) === allNames(r));
  const versions = others.map(({ against, r }) => `${contradictionsOf(against, r).join(', ')}: ${detailsText(r.sent!, formatDate, raw)}`);
  return { twoPeople: false, versions: [detailsText(records[0], formatDate, raw), ...new Set(versions)] };
}

/** Every group of the name, as a difference may be in one that the header does not show. */
const allNames = (s: Study) => nameGroups(s.name).filter(g => squeeze(g)).map(groupText).join(' / ');

/** "One, Ann, 01-Jan-1970, F, ID A1"; `raw` adds the name as it was sent. */
function detailsText(s: Study, formatDate: (d: string) => string, raw = false): string {
  const name = allNames(s);
  const sent = nameGroups(s.name).join('=').replace(/=+$/, '');
  const born = text(s.birthDate);
  return [
    name ? `${name}${raw ? ` (sent as "${sent}")` : ''}` : NO_NAME,
    born && (formatDate(born) || born),
    text(s.sex),
    text(s.mrn) && `ID ${text(s.mrn)}`,
    text(s.issuer) && `ID issuer ${text(s.issuer)}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** The details that an object saved with the study would carry. */
export const savedAs = (study: any, formatDate: (d: string) => string): string => detailsText(recordsOf(study)[0] ?? {}, formatDate);

/** What to tell the reader about series that are not here, and so were not checked. */
export function uncheckedText({ failed, loading }: { failed: number; loading: number }): string[] {
  const say = (n: number, one: string, more: string) =>
    n ? [`${n} series ${n === 1 ? one : more}, so ${n === 1 ? 'it was' : 'they were'} not checked.`] : [];
  return [...say(failed, 'could not be loaded', 'could not be loaded'), ...say(loading, 'is still loading', 'are still loading')];
}

/** Patient and study tags for an object saved with a study, each from the first series that has it, as in the header. */
export function savedTags(study: any): Record<string, any> {
  const patient = peopleOf(study)[0] ?? {};
  const instances = firstInstances(study);
  const tags: Record<string, any> = {
    PatientName: patient.name,
    PatientID: patient.mrn,
    PatientBirthDate: patient.birthDate,
    PatientSex: patient.sex,
    IssuerOfPatientID: text(patient.issuer) || undefined,
  };
  for (const tag of ['StudyDate', 'StudyTime', 'StudyID', 'AccessionNumber']) tags[tag] = instances.map(i => i[tag]).find(v => text(v));
  tags.ReferringPhysicianName = instances.map(i => i.ReferringPhysicianName).find(displayName);
  return tags;
}

const STRICTER: StudyRelation[] = ['prior', 'newer', 'same-day', 'undated', 'unconfirmed', 'different'];

/**
 * The strictest answer that any part of the two studies gives. Undefined when
 * either has nothing to compare. A study that holds two people is never confirmed.
 */
export function matchRecords(current: Study[], other: Study[]): StudyMatch | undefined {
  const all = current.flatMap((a, i) =>
    other.map(b => {
      const match = matchStudies(a, b);
      // The header shows the first person, so the one that differs has to be named.
      if (i > 0 && match.who && conflict(current[0], a)) match.who = { ...matchStudies(b, a).who!, inCurrent: true };
      return match;
    })
  );
  const relations = new Set(all.map(m => m.relation));
  // Two dates within one study leave the order open.
  if (relations.has('prior') && (relations.has('newer') || relations.has('same-day'))) all.push({ relation: 'undated', reasons: [] });
  const strictest = all.sort((a, b) => STRICTER.indexOf(b.relation) - STRICTER.indexOf(a.relation))[0];
  if (!strictest) return undefined;
  const mixed = [
    ...(holdsTwoPeople(current) ? ['more than one patient in the current study'] : []),
    ...(holdsTwoPeople(other) ? ['more than one patient in that study'] : []),
  ];
  if (!mixed.length) return strictest;
  const { relation, reasons, who } = strictest;
  return needsCheck(relation)
    ? { relation, reasons: [...mixed, ...reasons], who }
    : { relation: 'unconfirmed', reasons: mixed, who: whoIs(current[0], other[0]) };
}

/** What an open study is to the one being read. */
export function matchOpen(currentUid: string | undefined, current: any, study: any): StudyMatch {
  // Without a current study in the address nothing can be said of the others.
  if (!currentUid) return { relation: 'unknown', reasons: [] };
  if (study?.StudyInstanceUID === currentUid) return { relation: 'current', reasons: [] };
  return matchRecords(recordsOf(current), recordsOf(study)) ?? { relation: 'unknown', reasons: [] };
}

export const studyRelation = (currentUid: string | undefined, current: any, study: any): StudyRelation =>
  matchOpen(currentUid, current, study).relation;

// ---------- Which prior ----------

const NON_IMAGE = new Set(['KO', 'SR', 'PR', 'DOC', 'OT', 'REG', 'SEG', 'RTSTRUCT']);

const imageModalities = (modalities?: string) =>
  new Set(
    String(modalities ?? '')
      .toUpperCase()
      .split(/[\\/,\s]+/)
      .filter(m => m && !NON_IMAGE.has(m))
  );

/**
 * Rule 8: priors in the order a reader wants them. Those that share an image
 * modality with the current study first (a chest X-ray is compared with the
 * last chest X-ray, not with last week's MR), each newest first.
 */
export function rankPriors<T extends Study>(current: Study, studies: T[], relationOf: (s: T) => StudyRelation): T[] {
  const wanted = imageModalities(current.modalities);
  const shares = (s: T) => [...imageModalities(s.modalities)].some(m => wanted.has(m));
  const when = (s: T) => realDate(s.date) + realTime(s.time);
  return studies
    .filter(s => relationOf(s) === 'prior')
    .sort((a, b) => Number(shares(b)) - Number(shares(a)) || (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0));
}

export const modalitiesOf = (study: any) =>
  [...(study?.series ?? []).map((s: any) => s?.Modality ?? s?.instances?.[0]?.Modality), study?.Modality].filter(Boolean).join('\\');

/**
 * For hanging protocols: 0 for the study being read, which is the first of
 * `studies`; 1 for the prior to compare with, 2 for the next; -1 for every
 * study that is never hung by itself.
 */
export function studyOrder(study: any, studies: any[] = []): number {
  const current = studies[0];
  if (!study || !current) return -1;
  if (study.StudyInstanceUID === current.StudyInstanceUID) return 0;
  const open = studies.slice(1).filter(Boolean);
  const described = open.map(s => ({ ...(recordsOf(s)[0] ?? {}), modalities: modalitiesOf(s), study: s }));
  const ranked = rankPriors({ modalities: modalitiesOf(current) }, described, d =>
    studyRelation(current.StudyInstanceUID, current, d.study)
  );
  const i = ranked.findIndex(d => d.study.StudyInstanceUID === study.StudyInstanceUID);
  return i < 0 ? -1 : i + 1;
}

// ---------- Empty slots ----------

export type ArchiveCheck = 'searching' | 'done' | 'failed';

/**
 * Why a comparison slot is empty. `open` and `listed` are what the open studies
 * and those only in the archive are to the study being read; `view` is the
 * mammogram view the slot is for; `mixed`: the study being read holds two people.
 */
export function emptySlotText({ view, open, listed, archive, mixed }: { mixed?: boolean; view?: string; open: StudyRelation[]; listed: StudyRelation[]; archive: ArchiveCheck }): string {
  if (mixed) return 'No prior shown: more than one patient in this study';
  if (open.includes('prior')) return view ? `No prior ${view}` : 'No matching series in prior';
  if (archive === 'searching') return 'Looking for priors';
  const all = [...open, ...listed];
  if (listed.includes('prior')) return 'Prior not opened';
  if (all.includes('unconfirmed')) return 'Possible prior: patient not confirmed';
  for (const [relation, kind] of [['newer', 'newer'], ['same-day', 'same-day'], ['undated', 'undated']] as const) {
    if (all.includes(relation)) return `No earlier study: ${kind} study in series list`;
  }
  return archive === 'failed' ? 'Could not check for priors' : 'No prior found';
}

// ---------- Counts ----------

const KIND_COUNT: [StudyRelation, (n: number) => string][] = [
  ['prior', n => plural(n, 'prior')],
  ['newer', n => `${n} newer`],
  ['same-day', n => `${n} same-day`],
  ['undated', n => `${n} with order not known`],
  ['unconfirmed', n => `${n} not confirmed`],
  ['different', n => plural(n, 'different patient')],
];

/** "Open with 1 prior and 1 not confirmed" */
export function openLabel(ticked: StudyRelation[]): string {
  const parts = KIND_COUNT.map(([r, say]) => [ticked.filter(t => t === r).length, say] as const)
    .filter(([n]) => n)
    .map(([n, say]) => say(n));
  if (!parts.length) return 'Open';
  return `Open with ${parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0]}`;
}
