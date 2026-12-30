import { test, expect } from '@playwright/test';
import { asStated, fetchLines, readContent } from '../../extensions/leniewer-core/src/nonImage/reportContent';
import { labelRows } from '../../extensions/leniewer-core/src/rendering/labelRows';

/** Report layouts that lost a value, or put it on another image, when the engine read them. */
const code = (CodeValue: string, CodeMeaning = CodeValue, CodingSchemeDesignator = 'DCM') => ({ CodeValue, CodingSchemeDesignator, CodeMeaning });
const image = (uid: string, frame?: number) => ({ ValueType: 'IMAGE', ReferencedSOPSequence: { ReferencedSOPClassUID: 'ct', ReferencedSOPInstanceUID: uid, ...(frame && { ReferencedFrameNumber: frame }) } });
const line = (uid: string, name?: string) => ({ ValueType: 'SCOORD', ...(name && { ConceptNameCodeSequence: code(name) }), GraphicType: 'POLYLINE', GraphicData: [1, 2, 3, 4], ContentSequence: image(uid) });
const num = (name: string, value: any, unit: string | undefined, ...ContentSequence: any[]) => ({
  ValueType: 'NUM', ConceptNameCodeSequence: code(name),
  MeasuredValueSequence: { NumericValue: value, ...(unit && { MeasurementUnitsCodeSequence: code(unit, unit, 'UCUM') }) },
  ...(ContentSequence.length && { ContentSequence }),
});
const said = (name: string, value: string) => ({ ValueType: 'CODE', ConceptNameCodeSequence: code(name), ConceptCodeSequence: code(value) });
const group = (...items: any[]) => ({ ValueType: 'CONTAINER', ConceptNameCodeSequence: code('125007'), ContentSequence: items });
const uid = (UID: string) => ({ ValueType: 'UIDREF', ConceptNameCodeSequence: code('112040'), UID });
const section = (...ContentSequence: any[]) => ({ ValueType: 'CONTAINER', ConceptNameCodeSequence: code('126010'), ContentSequence });
const brief = (...sections: any[]) => {
  const { entries, unread } = readContent({ ContentSequence: sections });
  return [...entries.map(e => [e.labels.map(l => [l.label, l.value].filter(Boolean).join(': ').replace(/\u00a0/g, ' ')).join('; '), e.lines.map(l => l.ContentSequence.ReferencedSOPSequence?.ReferencedSOPInstanceUID).join() || (e.image ? `on ${e.image.uid}` : '-')].join(' @ ')), ...(unread ? [`unread ${unread}`] : [])];
};

const cases: [string, any[], string[]][] = [
  ['a value with its own line, beside the outline of the group', [group(line('six', 'outline'), num('Area', 500, 'mm2'), num('Long axis', 42, 'mm', line('ten')))], ['Area: 500 mm2 @ six', 'Long axis: 42 mm @ ten']],
  ['the same on one image: both lines are kept', [group(line('six', 'outline'), num('Area', 500, 'mm2'), num('Long axis', 42, 'mm', line('six')))], ['Area: 500 mm2; Long axis: 42 mm @ six,six']],
  ['a value with only a derivation', [group(num('SUV', 7, 'g/ml', said('Derivation', 'Mean')), num('Long axis', 31, 'mm', line('six')))], ['Long axis: 31 mm; SUV (Mean): 7 g/ml @ six']],
  ['a value with only an image', [group(num('Volume', 999, 'mm3', image('ten')), num('Long axis', 21, 'mm', line('six')))], ['Volume: 999 mm3 @ on ten', 'Long axis: 21 mm @ six']],
  ['a value on a frame', [group(num('Volume', 999, 'mm3', image('us', 17)))], ['Volume: 999 mm3 @ on us']],
  ['mean and maximum are told apart', [group(line('six', 'o'), num('Attenuation', 40, '[hnsf\'U]', said('Derivation', 'Mean')), num('Attenuation', 90, '[hnsf\'U]', said('Derivation', 'Maximum')))], ['Attenuation (Mean): 40 HU; Attenuation (Maximum): 90 HU @ six']],
  ['the text position is not the line', [group({ ...line('six', 'TextPosition'), GraphicType: 'POINT' }, line('six', 'outline'), num('Area', 500, 'mm2'))], ['Area: 500 mm2 @ six']],
  ['one volume of outlines on two images', [group(line('six', 'o'), line('ten', 'o'), num('Volume', 88, 'mm3'))], ['Volume: 88 mm3 (2 images together) @ six', 'Volume: 88 mm3 (2 images together) @ ten']],
  ['no unit, no number, nought', [group(num('A', 5, undefined), num('Ratio', 0, '1'), { ...num('B', undefined, 'mm'), MeasuredValueSequence: [], NumericValueQualifierCodeSequence: code('Failed') })], ['A: 5 (unit not stated); Ratio: 0; B: not stated (Failed) @ -']],
  ['the values of another date stay off the line of this one', [group(uid('1'), said('Time', 'Now'), num('Volume', 400, 'mm3', line('six'))), group(uid('1'), said('Time', 'Baseline'), num('Volume', 900, 'mm3'))], ['Volume: 400 mm3; Time: Now @ six', 'Volume: 900 mm3; Time: Baseline @ -']],
  ['compound units', [group(num('Slope', 5, "[hnsf'U]/s"), num('Variance', 250, "[hnsf'U]2"), num('SUV', 7, '{SUVbw}g/ml'), num('R', 2, '{a}/{b}'), num('N', 3, '{count}'))], ["Slope: 5 [hnsf'U]/s; Variance: 250 [hnsf'U]2; SUV: 7 g/ml SUVbw; R: 2 {a}/{b}; N: 3 count @ -"]],
  ['the side of a site, and the name of the lesion', [group({ ValueType: 'TEXT', ConceptNameCodeSequence: code('112039'), TextValue: 'Lesion 3' }, num('A', 5, 'mm'), { ...said('Site', 'Kidney'), ContentSequence: [said('Laterality', 'Left')] })], ['A: 5 mm; Name: Lesion 3; Site: Kidney (Left) @ -']],
  ['lines in space are kept apart', [group(num('A', 5, 'mm', { ...line('six'), ValueType: 'SCOORD3D' }), num('B', 6, 'mm', { ...line('six'), ValueType: 'SCOORD3D' }))], ['A: 5 mm @ -', 'B: 6 mm @ -']],
  ['a line without points', [group(num('A', 5, 'mm', { ...line('six'), GraphicData: undefined }), num('B', 6, 'mm', line('ten')))], ['A: 5 mm @ on six', 'B: 6 mm @ ten']],
  ['lines that do not exist, or lack points', [group(num('A', 5, 'mm', { ...line('six'), GraphicType: 'CIRCLE', GraphicData: [1, 2] }), num('B', 6, 'mm', { ...line('ten'), GraphicType: 'POLYGON' }))], ['A: 5 mm @ on six', 'B: 6 mm @ on ten']],
  ['a value that names two images', [group(num('A', 5, 'mm', image('six'), image('six'), image('ten')))], ['A: 5 mm (2 images together) @ on six', 'A: 5 mm (2 images together) @ on ten']],
  ['a line that points to its image', [group(num('A', 5, 'mm', { ...line('x'), ContentSequence: { ReferencedContentItemIdentifier: [1, 1, 2] } })), image('ten')], ['A: 5 mm @ ten']],
  ['finding and site', [group(num('A', 5, 'mm', line('six')), said('121071', 'Nodule'), said('363698007', 'Lung'))], ['A: 5 mm; 121071: Nodule; 363698007: Lung @ six']],
  ['a line that is pointed to', [group(line('six', 'outline')), group(num('A', 5, 'mm', { ReferencedContentItemIdentifier: [1, 1, 1, 1] }))], ['No values @ six', 'A: 5 mm @ six']],
];
for (const [what, groups, expected] of cases)
  test(`safety: ${what}`, () => {
    expect(brief(section(...groups))).toEqual(expected.map(e => e.replace('No values', '')));
  });

test('safety: a second section is read, and values elsewhere are counted', () => {
  expect(brief(section(group(num('A', 1, 'mm'))), section(group(num('B', 88, 'mm'))), { ValueType: 'CONTAINER', ConceptNameCodeSequence: code('x'), ContentSequence: [num('C', 3, 'mm')] })).toEqual(['A: 1 mm @ -', 'B: 88 mm @ -', 'unread 1']);
});

test('safety: numbers stand as the report states them', () => {
  expect([0, '0.00', 0.00112, -0.004, 42.5, '42.50', 1234.567891, 0.000012345678, 1e-7, -40, 120000, [3, 4]].map(asStated)).toEqual(['0', '0.00', '0.00112', '-0.004', '42.5', '42.50', '1234.5679', '0.00001235', '1e-7', '-40', '120000', '3 / 4']);
});

test('safety: every line that DICOM allows on an image is drawn, and no broken one', () => {
  const drawn = (GraphicType: string, GraphicData: any) => readContent({ ContentSequence: [section(group({ ...line('six'), GraphicType, GraphicData }))] }).entries[0].lines.length;
  const n = (count: number) => Array.from({ length: count }, (_, i) => i);
  expect([drawn('POINT', n(2)), drawn('MULTIPOINT', n(6)), drawn('POLYLINE', n(4)), drawn('POLYLINE', new Float32Array(9000)), drawn('CIRCLE', n(4)), drawn('ELLIPSE', n(8)), drawn('ELLIPSE', { BulkDataURI: 'x' })]).toEqual([1, 1, 1, 1, 1, 1, 1]);
  expect([drawn('POINT', n(1)), drawn('POLYLINE', n(5)), drawn('POLYLINE', [1, 2, NaN, 4]), drawn('CIRCLE', n(2)), drawn('ELLIPSE', n(6)), drawn('POLYGON', n(8)), drawn('POLYLINE', undefined)]).toEqual([0, 0, 0, 0, 0, 0, 0]);
});

test('the stored report is left as it is', () => {
  const root = { ContentSequence: [section(group(line('six', 'o'), num('A', 1, 'mm')))] };
  const before = JSON.stringify(root);
  readContent(root).entries[0].lines[0].GraphicType = 'x';
  expect(JSON.stringify(root)).toBe(before);
});

test('safety: lines the archive sends apart are checked once they are there', async () => {
  const sent: Record<string, any> = {
    good: new Float32Array([30.5, 50, 70, 50.25]).buffer, empty: new ArrayBuffer(0), odd: new Float32Array([1, 2, 3]).buffer, few: new Float32Array([1, 2]).buffer,
    torn: new ArrayBuffer(17), nan: new Float32Array([1, 2, NaN, 4]).buffer, nothing: undefined, bytes: new Uint8Array([1, 2, 3, 4]),
  };
  const apart = (BulkDataURI: string) => ({ ...line('six'), GraphicData: { BulkDataURI } });
  const root = { ContentSequence: [section(...Object.keys(sent).map(key => group(num(key, 5, 'mm', apart(key)))), group(num('two', 6, 'mm', apart('empty'), line('six'))))] };
  const before = JSON.stringify(root);
  const { entries } = readContent(root);
  await fetchLines(entries, async uri => sent[uri]);
  expect(entries.map(e => [e.lines.map(l => [...l.GraphicData]), e.missing])).toEqual([[[[30.5, 50, 70, 50.25]], 0], ...Array(7).fill([[], 1]), [[[1, 2, 3, 4]], 1]]);
  expect(JSON.stringify(root), 'the stored report').toBe(before);
  await expect(fetchLines(readContent(root).entries, () => Promise.reject(new Error('no connection')))).rejects.toThrow('no connection');
});

test('the rows of a label: eight at most after wrapping, whole values only, a number with its unit', () => {
  const [{ labels }] = readContent({ ContentSequence: [section(group(num('Long axis', 42, 'mm')))] }).entries;
  expect(labelRows([`Long axis: ${labels[0].value}`], 13)).toEqual(['Long axis:', '42 mm']);
  expect(labelRows(['a: 1', 'b: 2'])).toEqual(['a: 1', 'b: 2']);
  const eight = Array.from({ length: 8 }, (_, n) => `v${n}`);
  expect(labelRows(eight)).toEqual(eight);
  expect(labelRows([...eight, 'v8'])).toEqual([...eight.slice(0, 7), 'more in the list above']);
  expect(labelRows(['one two', 'one two', 'one two', 'one two six'], 4)).toEqual(['one', 'two', 'one', 'two', 'one', 'two', 'more in the list above']);
  expect(labelRows(['a b c d e f g h i j'], 1)).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'more in the list above']);
});
