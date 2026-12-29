/**
 * The measurements of a report (DICOM SR, TID 1500), read from what is stored.
 *
 * The engine's own reading lost values that say how they were derived, put a
 * value on another line's image, rounded small numbers to nought and stopped at
 * a missing unit. So the values, names and places come from here; the engine is
 * only given the lines to draw.
 */
export type Label = { label?: string; value?: string; /** In the list only, not on the image. */ extra?: boolean };
type Place = { uid: string; frame: number };
export type Entry = { labels: Label[]; lines: any[]; image?: Place };

const list = (v: any): any[] => (Array.isArray(v) ? v : v ? [v] : []);
const first = (v: any): any => list(v)[0];
const codeOf = (item: any): string | undefined => first(item?.ConceptNameCodeSequence)?.CodeValue;
const wordsOf = (code: any): string => `${first(code)?.CodeMeaning || first(code)?.CodeValue || ''}`.trim();

const SECTION = '126010';
const GROUP = '125007';
const TRACKING = ['112039', '112040'];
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
  if (unit === '1') return '';
  if (/^\[hnsf/i.test(unit)) return 'HU';
  return unit.replace(/^\{(.*)\}$/, '$1') || wordsOf(code) || '(unit not stated)';
}

function labelOf(num: any, children: any[]): Label {
  const how = children.map(i => (i.ValueType === 'CODE' ? wordsOf(i.ConceptCodeSequence) : i.ValueType === 'TEXT' ? `${i.TextValue ?? ''}`.trim() : '')).filter(Boolean);
  const label = (wordsOf(num.ConceptNameCodeSequence) || 'Unnamed value') + (how.length ? ` (${how.join(', ')})` : '');
  const measured = first(num.MeasuredValueSequence);
  const number = asStated(measured?.NumericValue);
  const why = wordsOf(num.NumericValueQualifierCodeSequence);
  return { label, value: number ? `${number} ${unitOf(measured)}`.trim() + (why ? ` (${why})` : '') : `not stated${why ? ` (${why})` : ''}` };
}

/** A name that is given to the group: what was found, where, and remarks. */
function remarkOf(item: any): Label | undefined {
  if (TRACKING.includes(codeOf(item)!)) return undefined;
  const code = first(item.ConceptCodeSequence);
  const value = item.ValueType === 'CODE' ? wordsOf(code) : item.ValueType === 'TEXT' ? `${item.TextValue ?? ''}`.trim() : '';
  if (!value) return undefined;
  const free = code?.CodeValue === 'CORNERSTONEFREETEXT';
  return { label: free ? '' : wordsOf(item.ConceptNameCodeSequence), value, extra: !SHOWN.includes(codeOf(item)!) };
}

const isLine = (item: any) => ['SCOORD', 'SCOORD3D'].includes(item?.ValueType) && codeOf(item) !== 'TextPosition';
const placeOf = (item: any): Place | undefined => {
  const ref = first(item?.ReferencedSOPSequence);
  return ref?.ReferencedSOPInstanceUID ? { uid: ref.ReferencedSOPInstanceUID, frame: Number(first(ref.ReferencedFrameNumber)) || 1 } : undefined;
};
const underLine = (line: any): any => list(line.ContentSequence).find(i => i?.ReferencedSOPSequence) ?? first(line.ContentSequence);

/** A line as the engine takes it: a copy, so that the stored report stays as it is. */
const forEngine = (line: any) => {
  const under = underLine(line);
  const ref = first(under?.ReferencedSOPSequence);
  return {
    ValueType: line.ValueType,
    GraphicType: line.GraphicType,
    GraphicData: line.GraphicData?.BulkDataURI ? { ...line.GraphicData } : line.GraphicData,
    ReferencedFrameOfReferenceUID: line.ReferencedFrameOfReferenceUID,
    ContentSequence: {
      ReferencedFrameOfReferenceSequence: under?.ReferencedFrameOfReferenceSequence,
      ...(ref ? { ReferencedSOPSequence: { ...ref, ReferencedFrameNumber: first(ref.ReferencedFrameNumber) } } : {}),
    },
  };
};

const keyOf = (line: any) => {
  const place = placeOf(underLine(line));
  return place ? `${place.uid}:${place.frame}` : line.ValueType;
};

/** The report in entries that lie on one image each, or on none; and how many of its values stand elsewhere in it. */
export function readContent(root: any): { entries: Entry[]; unread: number } {
  /** Items may point to another one by its position in the report instead of holding it. */
  const childrenOf = (item: any): any[] =>
    list(item?.ContentSequence).map(child => {
      const path = list(child?.ReferencedContentItemIdentifier).map(Number);
      if (!path.length) return child;
      return path.slice(1).reduce((at, n) => list(at?.ContentSequence)[n - 1], root);
    }).filter(Boolean);

  let read = 0;
  const all: (Entry & { lesion?: string; key: string; values: Label[]; remarks: Label[] })[] = [];
  const sections = list(root?.ContentSequence).filter(s => codeOf(s) === SECTION);
  for (const group of sections.flatMap(s => list(s.ContentSequence)).filter(g => codeOf(g) === GROUP)) {
    const items = childrenOf(group);
    const lesion = items.find(i => codeOf(i) === '112040')?.UID;
    const remarks = items.map(remarkOf).filter(Boolean) as Label[];
    const parts = new Map<string, (typeof all)[number]>();
    const at = (key: string, line?: any, image?: Place) => {
      const part = parts.get(key) ?? { key, lesion, lines: [], labels: [], values: [], remarks, image };
      if (line && !part.lines.includes(line)) part.lines.push(line);
      parts.set(key, part);
      return part;
    };
    const outlines = items.filter(isLine);
    outlines.forEach(line => at(keyOf(line), line));
    const loose: Label[] = [];
    for (const num of items.filter(i => i?.ValueType === 'NUM')) {
      read++;
      const children = childrenOf(num);
      const label = labelOf(num, children);
      const found = children.filter(isLine);
      // Beside the line itself, which has no name, may stand named points that belong to it.
      const plain = found.filter(l => !codeOf(l));
      const lines = plain.length ? plain : found;
      const images = children.filter(i => i.ValueType === 'IMAGE' && first(i.ReferencedSOPSequence)?.ReferencedSOPClassUID !== SEGMENTATION).map(placeOf).filter(Boolean) as Place[];
      const keys = new Set<string>();
      if (lines.length) lines.forEach(line => keys.add(at(keyOf(line), line).key));
      else if (images.length === 1) keys.add(at(`${images[0].uid}:${images[0].frame}`, undefined, images[0]).key);
      else if (images.length) keys.add(at('many images').key);
      else if (outlines.length) outlines.forEach(line => keys.add(keyOf(line)));
      else {
        loose.push(label);
        continue;
      }
      const together = keys.size > 1 ? keys.size : images.length > 1 && !lines.length ? images.length : 0;
      keys.forEach(key => at(key).values.push(together ? { ...label, value: `${label.value} (${together} images together)` } : label));
    }
    // A value without a place belongs to the group's line if there is exactly one place.
    if (loose.length || !parts.size) (parts.size === 1 ? [...parts.values()][0] : at('no place')).values.push(...loose);
    all.push(...parts.values());
  }
  // Values given in a group of their own go to the lesion's line, if it has exactly one.
  const kept = all.filter(part => {
    const placed = part.key === 'no place' && part.lesion ? all.filter(p => p.lesion === part.lesion && p.lines.length) : [];
    if (placed.length !== 1) return true;
    placed[0].values.push(...part.values);
    placed[0].remarks = [...placed[0].remarks, ...part.remarks.filter(r => !placed[0].remarks.some(o => o.label === r.label && o.value === r.value))];
    return false;
  });
  const count = (item: any): number => list(item?.ContentSequence).reduce((n, i) => n + (i?.ValueType === 'NUM' ? 1 : 0) + count(i), 0);
  return {
    entries: kept.map(({ values, remarks, lines, image }) => ({ labels: [...values, ...remarks], lines: lines.map(forEngine), image: lines.length ? undefined : image })),
    unread: count(root) - read,
  };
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
