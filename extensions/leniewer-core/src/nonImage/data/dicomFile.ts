import * as dicomParser from 'dicom-parser';
import { inflateSync } from 'fflate';
import { parseDecimal, RawChannel, RawGroup } from './ecg';
import { OpenProblem } from './problem';

/** The only place that reads DICOM elements: turns a file into the plain inputs of ecg.ts, video.ts and pdf.ts. */
export type DicomFile = { dataSet: any; bytes: Uint8Array; transferSyntax?: string };

function inflate(bytes: Uint8Array, position: number) {
  const body = inflateSync(bytes.subarray(position));
  const out = new Uint8Array(position + body.length);
  out.set(bytes.subarray(0, position));
  out.set(body, position);
  return out;
}

export function readDicomFile(bytes: Uint8Array, expectedSopInstanceUid: string): DicomFile {
  let dataSet: any;
  try {
    dataSet = dicomParser.parseDicom(bytes, { inflater: inflate } as any);
  } catch {
    throw new OpenProblem('damaged', 'The file ends early or cannot be read.');
  }
  // Never show one item's content under another's name.
  if (dataSet.string('x00080018') !== expectedSopInstanceUid) {
    throw new OpenProblem('failed', 'The archive sent a different file from the one asked for.');
  }
  return { dataSet, bytes: dataSet.byteArray, transferSyntax: dataSet.string('x00020010') };
}

const CHARSETS: Record<string, string> = { 'ISO_IR 192': 'utf-8', GB18030: 'gb18030', GBK: 'gbk' };

export function readWaveformGroups({ dataSet, bytes, transferSyntax }: DicomFile): RawGroup[] {
  const decoder = new TextDecoder(CHARSETS[dataSet.string('x00080005')] ?? 'windows-1252');
  const text = (ds: any, tag: string) => {
    const e = ds?.elements[tag];
    if (!e?.length) return undefined;
    return decoder.decode(bytes.subarray(e.dataOffset, e.dataOffset + e.length)).replace(/[\0 ]+$/, '').trim() || undefined;
  };
  // Undefined only when the attribute is not in the file: a value that is there but empty or unreadable is NaN.
  const number = (ds: any, tag: string) => (ds?.elements[tag] ? parseDecimal(text(ds, tag)) : undefined);
  const items = (ds: any, tag: string): any[] => (ds?.elements[tag]?.items ?? []).map((i: any) => i.dataSet);
  const littleEndian = transferSyntax !== '1.2.840.10008.1.2.2';

  return items(dataSet, 'x54000100').map((g): RawGroup => {
    const data = g.elements.x54001010;
    const bitsAllocated = g.uint16('x54001004') ?? 0;
    const padding = g.elements.x5400100a;
    const interpretation = text(g, 'x54001006') ?? '';
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const readPadding = () => {
      if (!padding || padding.length < bitsAllocated / 8) return undefined;
      const at = padding.dataOffset;
      if (interpretation === 'SS') return view.getInt16(at, littleEndian);
      if (interpretation === 'US') return view.getUint16(at, littleEndian);
      if (interpretation === 'SL') return view.getInt32(at, littleEndian);
      if (interpretation === 'UL') return view.getUint32(at, littleEndian);
      return interpretation === 'SB' ? view.getInt8(at) : view.getUint8(at);
    };
    return {
      label: text(g, 'x003a0020'),
      channelCount: g.uint16('x003a0005') ?? 0,
      sampleCount: g.uint32('x003a0010') ?? 0,
      frequency: number(g, 'x003a001a'),
      bitsAllocated,
      interpretation,
      littleEndian,
      padding: readPadding(),
      data: data ? bytes.subarray(data.dataOffset, data.dataOffset + data.length) : new Uint8Array(0),
      channels: items(g, 'x003a0200').map((c): RawChannel => {
        const [source] = items(c, 'x003a0208');
        const [unit] = items(c, 'x003a0211');
        return {
          label: text(c, 'x003a0203'),
          source: text(source, 'x00080104'),
          sensitivity: number(c, 'x003a0210'),
          unit: text(unit, 'x00080100'),
          unitScheme: text(unit, 'x00080102'),
          correction: number(c, 'x003a0212'),
          baseline: number(c, 'x003a0213'),
          timeSkew: number(c, 'x003a0214'),
          sampleSkew: number(c, 'x003a0215'),
        };
      }),
    };
  });
}

export function readDocument({ dataSet, bytes }: DicomFile): Uint8Array {
  const e = dataSet.elements.x00420011;
  if (!e?.length) throw new OpenProblem('damaged', 'The file holds no document.');
  const stated = dataSet.uint32('x00420015');
  if (stated > e.length) throw new OpenProblem('damaged', 'The document is cut short.');
  return bytes.subarray(e.dataOffset, e.dataOffset + (stated || e.length));
}

/** All fragments of the encapsulated stream, joined. */
export function readVideoStream({ dataSet, bytes }: DicomFile): Uint8Array {
  const fragments: { position: number; length: number }[] = dataSet.elements.x7fe00010?.fragments ?? [];
  if (!fragments.length) throw new OpenProblem('damaged', 'The file holds no video.');
  const out = new Uint8Array(fragments.reduce((n, f) => n + f.length, 0));
  let at = 0;
  for (const f of fragments) {
    out.set(bytes.subarray(f.position, f.position + f.length), at);
    at += f.length;
  }
  return out;
}
