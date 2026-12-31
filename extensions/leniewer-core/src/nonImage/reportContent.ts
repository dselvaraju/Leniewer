/**
 * The measurements of a report (DICOM SR, TID 1500), read from what is stored.
 *
 * The engine's own reading lost values that say how they were derived, put a
 * value on another line's image, rounded small numbers to nought and stopped at
 * a missing unit. So the values, names and places come from here; the engine is
 * only given the lines to draw.
 */
export type Label = { label?: string; value?: string; /** In the list only, not on the image. */ extra?: boolean };
/** An image; `frames` when several were named, no `frame` when none was. */
export type Place = { uid: string; frame?: number; frames?: number };
export type Entry = { labels: Label[]; lines: any[]; image?: Place; /** Where it belongs, if it is not one image. */ place?: string; /** Lines that can't be read. */ missing: number };

const list = (v: any): any[] => (Array.isArray(v) ? v : v ? [v] : []);
const first = (v: any): any => list(v)[0];
const codeOf = (item: any): string | undefined => first(item?.ConceptNameCodeSequence)?.CodeValue;
const wordsOf = (code: any): string => `${first(code)?.CodeMeaning || first(code)?.CodeValue || ''}`.trim();

const SECTION = '126010';
const GROUP = '125007';
const LIBRARY = '111028';
/** Finding, its site (two code schemes) and the comment stand on the image too. */
const SHOWN = ['121071', '363698007', 'G-C0E3', '121106'];
const SEGMENTATION = '1.2.840.10008.5.1.4.1.1.66.4';

/** As stated. Only digits past the fourth (of a small number, past its fourth that counts) are rounded away. */
export function asStated(value: any): string {
  if (Array.isArray(value)) return value.map(asStated).join(' / ');
  const text = `${value ?? ''}`.trim();
  const n = Number(text);
  if (!text || !Number.isFinite(n)) return text;
  const small = n && Math.abs(n) < 1 ? 3 - Math.floor(Math.log10(Math.abs(n))) : 4;
  const decimals = Math.min(100, small);
  return /e/i.test(text) || (text.split('.')[1]?.length ?? 0) > decimals ? `${Number(n.toFixed(decimals))}` : text;
}

function unitOf(measured: any): string {
  const code = first(measured?.MeasurementUnitsCodeSequence);
  const unit = `${code?.CodeValue ?? ''}`.trim();
  // Only the whole code: "[hnsf'U]/s" is another unit.
  if (unit === "[hnsf'U]") return 'HU';
  if (unit === '{SUVbw}g/ml') return 'g/ml SUVbw';
  // The codes of other schemes are numbers without a meaning to the reader.
  if (code?.CodingSchemeDesignator && code.CodingSchemeDesignator !== 'UCUM') return wordsOf(code) || unit;
  if (unit === '1') return '';
  return unit.replace(/^\{([^{}]*)\}$/, '$1') || wordsOf(code) || '(unit not stated)';
}

type Children = (item: any) => any[];

/** What an item says, with what is said of it: "Kidney (Left)". */
function saying(item: any, childrenOf: Children): string {
  const own = item.ValueType === 'CODE' ? wordsOf(item.ConceptCodeSequence) : `${item[{ TEXT: 'TextValue', DATE: 'Date', TIME: 'Time', DATETIME: 'DateTime' }[item.ValueType as string] ?? ''] ?? ''}`.trim();
  return own && named(own, item, childrenOf);
}
function named(name: string, item: any, childrenOf: Children): string {
  const more = childrenOf(item).map(i => saying(i, childrenOf)).filter(Boolean);
  return more.length ? `${name} (${more.join(', ')})` : name;
}

function labelOf(num: any, childrenOf: Children): Label {
  const label = named(wordsOf(num.ConceptNameCodeSequence) || 'Unnamed value', num, childrenOf);
  const measured = first(num.MeasuredValueSequence);
  const number = asStated(measured?.NumericValue);
  const why = wordsOf(num.NumericValueQualifierCodeSequence);
  // With no-break spaces, so that no row of a label ends between a number and its unit.
  const amount = `${number} ${unitOf(measured)}`.trim().replace(/ /g, '\u00a0');
  return { label, value: number ? amount + (why ? ` (${why})` : '') : `not stated${why ? ` (${why})` : ''}` };
}

/** What is said of the group: its name, what was found, where, when, and remarks. */
function remarkOf(item: any, childrenOf: Children): Label | undefined {
  const value = saying(item, childrenOf);
  if (codeOf(item) === '112039') return !value || /^cornerstone/i.test(value) ? undefined : { label: 'Name', value, extra: true };
  if (!value) return undefined;
  const free = first(item.ConceptCodeSequence)?.CodeValue === 'CORNERSTONEFREETEXT';
  return { label: free ? '' : wordsOf(item.ConceptNameCodeSequence), value, extra: !SHOWN.includes(codeOf(item)!) };
}

const isLine = (item: any) => ['SCOORD', 'SCOORD3D'].includes(item?.ValueType) && codeOf(item) !== 'TextPosition';
/**
 * Whether the engine can take it: a kind of line there is, with its number of points. One that it can't stopped
 * all others on that image, of other reports too. It draws no line in space, and one kind of those did the same.
 */
const LINES: Record<string, (points: number) => boolean> = { POINT: n => n === 1, MULTIPOINT: n => n > 0, POLYLINE: n => n > 1, CIRCLE: n => n === 2, ELLIPSE: n => n === 4 };
const canDraw = ({ ValueType, GraphicType, GraphicData }: any) => {
  if (ValueType !== 'SCOORD' || !LINES[GraphicType] || !GraphicData) return false;
  // Sent apart by the archive: `fetchLines` asks again once it is there.
  if (GraphicData.BulkDataURI) return true;
  const numbers = Array.from(GraphicData as ArrayLike<unknown>, Number);
  return numbers.length % 2 === 0 && numbers.every(Number.isFinite) && LINES[GraphicType](numbers.length / 2);
};
const placeOf = (item: any): Place | undefined => {
  const ref = first(item?.ReferencedSOPSequence);
  const frames = list(ref?.ReferencedFrameNumber).map(Number).filter(Boolean);
  return ref?.ReferencedSOPInstanceUID ? { uid: ref.ReferencedSOPInstanceUID, frame: frames[0], frames: frames.length > 1 ? frames.length : undefined } : undefined;
};
const keyOf = ({ uid, frame }: Place) => `${uid}:${frame ?? 1}`;
const isSegmentation = (item: any) => first(item?.ReferencedSOPSequence)?.ReferencedSOPClassUID === SEGMENTATION;

/** A line as the engine takes it: a copy, so that the stored report stays as it is. */
const forEngine = (line: any, under: any) => {
  const ref = first(under?.ReferencedSOPSequence);
  return {
    ValueType: line.ValueType,
    GraphicType: line.GraphicType,
    GraphicData: line.GraphicData,
    ReferencedFrameOfReferenceUID: line.ReferencedFrameOfReferenceUID,
    ContentSequence: {
      ReferencedFrameOfReferenceSequence: under?.ReferencedFrameOfReferenceSequence,
      ...(ref ? { ReferencedSOPSequence: { ...ref, ReferencedFrameNumber: first(ref.ReferencedFrameNumber) } } : {}),
    },
  };
};

/** The report in entries that lie on one image each, or on none; and how many of its values and remarks stand elsewhere in it. */
export function readContent(root: any): { entries: Entry[]; unread: number; remarks: number } {
  /** Items may point to another one by its position in the report instead of holding it. */
  const childrenOf: Children = item =>
    list(item?.ContentSequence).map(child => {
      const path = list(child?.ReferencedContentItemIdentifier).map(Number);
      return path.length ? path.slice(1).reduce((at, n) => list(at?.ContentSequence)[n - 1], root) : child;
    }).filter(Boolean);
  const underLine = (line: any) => childrenOf(line).find(i => i.ReferencedSOPSequence) ?? childrenOf(line)[0];

  const read = new Set<any>();
  const entries: Entry[] = [];
  /** A line without an image of its own, or in space, is kept apart from every other. */
  const apart = new Map<any, string>();
  const sections = list(root?.ContentSequence).filter(s => codeOf(s) === SECTION);
  for (const group of sections.flatMap(s => list(s.ContentSequence)).filter(g => codeOf(g) === GROUP)) {
    const items = childrenOf(group);
    const parts = new Map<string, { values: Label[]; lines: any[]; image?: Place; place?: string }>();
    const at = (key: string, image?: Place, place?: string) => {
      if (!parts.has(key)) parts.set(key, { values: [], lines: [], image, place });
      return key;
    };
    const atLine = (line: any) => {
      const image = line.ValueType === 'SCOORD' ? placeOf(underLine(line)) : undefined;
      if (!image && !apart.has(line)) apart.set(line, `apart ${apart.size}`);
      const key = at(image ? keyOf(image) : apart.get(line)!, image);
      const { lines } = parts.get(key)!;
      if (!lines.includes(line)) lines.push(line);
      return key;
    };
    const outlines = items.filter(isLine).map(atLine);
    const loose: Label[] = [];
    let onSegmentation = items.some(isSegmentation);
    for (const num of items.filter(i => i.ValueType === 'NUM')) {
      read.add(num);
      const label = labelOf(num, childrenOf);
      const children = childrenOf(num);
      const found = children.filter(isLine);
      // Beside the line itself, which has no name, may stand named points that belong to it.
      const plain = found.filter(l => !codeOf(l));
      const images = new Map(children.filter(i => i.ValueType === 'IMAGE' && !isSegmentation(i)).map(placeOf).filter(Boolean).map(p => [keyOf(p!), p!]));
      onSegmentation ||= children.some(isSegmentation);
      let keys: string[];
      let together = 0;
      if (found.length) keys = (plain.length ? plain : found).map(atLine);
      else if (images.size > 4) {
        keys = [at('many images', undefined, `On ${images.size} images, no line given`)];
        together = images.size;
      } else if (images.size) keys = [...images].map(([key, image]) => at(key, image));
      else if (outlines.length) keys = outlines;
      else {
        loose.push(label);
        continue;
      }
      keys = [...new Set(keys)];
      together ||= keys.length;
      const what = keys.some(key => key.startsWith('apart')) ? 'lines' : 'images';
      keys.forEach(key => parts.get(key)!.values.push(together > 1 ? { ...label, value: `${label.value} (${together} ${what} together)` } : label));
    }
    // A value without a place belongs to the group's line if there is exactly one place. It never
    // goes to the line of another group, though the lesion be the same: that may be of another date.
    if (loose.length || !parts.size) {
      const key = parts.size === 1 ? [...parts.keys()][0] : at('no place', undefined, onSegmentation ? 'Measured on a segmentation' : undefined);
      parts.get(key)!.values.push(...loose);
    }
    const remarks = items.map(i => remarkOf(i, childrenOf)).filter(Boolean) as Label[];
    for (const { values, lines, image, place } of parts.values()) {
      const drawn = lines.filter(canDraw);
      entries.push({
        labels: [...values, ...remarks],
        lines: drawn.map(line => forEngine(line, underLine(line))),
        image,
        place: lines.some(line => line.ValueType === 'SCOORD3D') ? 'Its line is given in space and is not drawn' : place,
        missing: lines.length - drawn.length,
      });
    }
  }
  /** Outside the groups; what only describes the report as a whole (who, how, which images) is not counted. */
  let remarks = 0;
  const values = new Set<any>();
  const walk = (item: any, inGroup: boolean) =>
    list(item?.ContentSequence).forEach(i => {
      if (i?.ValueType === 'NUM') values.add(i);
      if (!inGroup && ['TEXT', 'CODE'].includes(i?.ValueType) && i.RelationshipType === 'CONTAINS') remarks++;
      if (codeOf(i) !== LIBRARY) walk(i, inGroup || codeOf(i) === GROUP);
    });
  walk(root, false);
  return { entries, unread: [...values].filter(v => !read.has(v)).length, remarks };
}

/** Points as the archive sends them apart: numbers of four bytes, the lowest first. None, if it is anything else. */
const pointsIn = (sent: any) => (sent instanceof ArrayBuffer && sent.byteLength % 4 === 0 ? new Float32Array(sent) : []);

/** Fetches the lines that the archive sends apart, and leaves out those that turn out to be broken. */
export async function fetchLines(entries: Entry[], fetch: (BulkDataURI: string) => Promise<unknown>): Promise<void> {
  await Promise.all(
    entries.map(async entry => {
      const lines = await Promise.all(entry.lines.map(async line => (line.GraphicData.BulkDataURI ? { ...line, GraphicData: pointsIn(await fetch(line.GraphicData.BulkDataURI)) } : line)));
      const drawn = lines.filter(canDraw);
      entry.missing += lines.length - drawn.length;
      entry.lines = drawn;
    })
  );
}

/** The entries as a report the engine can read: only lines, one group for each entry, in order. */
export function linesOnly(entries: Entry[]): any[] {
  const code = (CodeValue: string) => ({ CodeValue, CodingSchemeDesignator: 'DCM', CodeMeaning: CodeValue });
  const ContentSequence = entries.map((entry, n) => ({
    ValueType: 'CONTAINER',
    ConceptNameCodeSequence: code(GROUP),
    ContentSequence: [
      { ValueType: 'UIDREF', ConceptNameCodeSequence: code('112040'), UID: `leniewer-part-${n}` },
      { ValueType: 'TEXT', ConceptNameCodeSequence: code('112039'), TextValue: '' },
      ...entry.lines.map(line => ({ ValueType: 'NUM', ConceptNameCodeSequence: code('line'), ContentSequence: line })),
    ],
  }));
  return [{ ValueType: 'CONTAINER', ConceptNameCodeSequence: code(SECTION), ContentSequence }];
}
