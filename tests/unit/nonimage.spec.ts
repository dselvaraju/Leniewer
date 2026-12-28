import { expect, test } from '@playwright/test';
import { describeItem, describeOther } from '../../extensions/leniewer-core/src/nonImage/classify';
import { decodeGroup, leadName, millivoltsPer, RawGroup, toMillivolts } from '../../extensions/leniewer-core/src/nonImage/data/ecg';
import { layoutEcg, timeToX, valueToY } from '../../extensions/leniewer-core/src/nonImage/data/ecgLayout';
import { unpackMultipart } from '../../extensions/leniewer-core/src/nonImage/data/multipart';
import { checkVideoStream } from '../../extensions/leniewer-core/src/nonImage/data/video';

/** Parsing and scaling of ECG, PDF and video objects against known answers. No browser, no archive. */
const ascii = (s: string) => Uint8Array.from(s, c => c.charCodeAt(0));
const join = (...parts: Uint8Array[]) => Uint8Array.from(parts.flatMap(p => [...p]));
const kindOf = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as { kind?: string }).kind;
  }
  return 'no error';
};

const mv = { sensitivity: 1, unit: 'mV', unitScheme: 'UCUM' };

function group(samples: number[][], patch: Partial<RawGroup> = {}): RawGroup {
  const [channels, count] = [samples.length, samples[0].length];
  const data = new Uint8Array(channels * count * 2);
  const view = new DataView(data.buffer);
  samples.forEach((ch, c) => ch.forEach((v, s) => view.setInt16((s * channels + c) * 2, v, patch.littleEndian ?? true)));
  return {
    channelCount: channels,
    sampleCount: count,
    frequency: 500,
    bitsAllocated: 16,
    interpretation: 'SS',
    littleEndian: true,
    data,
    channels: samples.map((_, i) => ({ label: `L${i}`, ...mv })),
    ...patch,
  };
}

test('multipart: the file comes out exactly, even when it contains line breaks and dashes', () => {
  const body = join(ascii('\r\n--not the end\r\n\r\n'), Uint8Array.from([0, 255, 13, 10, 45, 45, 0]));
  const type = 'multipart/related; type="application/dicom"; boundary=b-1';
  const head = (length: string) => ascii(`--b-1\r\nContent-Type: application/dicom\r\n${length}\r\n`);
  const end = ascii('\r\n--b-1--');
  for (const length of ['', `Content-Length: ${body.length}\r\n`, 'Content-Length: 3\r\n']) {
    expect([...unpackMultipart(join(head(length), body, end), type)]).toEqual([...body]);
  }
  expect([...unpackMultipart(join(head(''), body, end), type.replace('b-1', '"b-1"'))]).toEqual([...body]);
  expect(kindOf(() => unpackMultipart(join(head(''), body), type))).toBe('failed');
  expect([...unpackMultipart(body, 'application/dicom')]).toEqual([...body]);
});

test('amplitude = sample x sensitivity x correction + baseline, in mV', () => {
  // 100 x 2.5 uV x 1.2 + 50 uV = 350 uV
  const c = { sensitivity: 2.5, correction: 1.2, baseline: 50, unit: 'uV', unitScheme: 'UCUM' };
  expect(toMillivolts(100, c)).toBeCloseTo(0.35, 9);
  expect(toMillivolts(-3, { sensitivity: 0.001, unit: 'V', unitScheme: 'UCUM' })).toBeCloseTo(-3, 9);
  expect(['V', 'mV', 'uV', 'nV'].map(u => millivoltsPer(u, 'UCUM'))).toEqual([1000, 1, 0.001, 1e-6]);
  // MV is megavolt, and a unit from another coding scheme is not trusted.
  expect([millivoltsPer('MV', 'UCUM'), millivoltsPer('mV', 'LOCAL'), millivoltsPer('mV'), millivoltsPer()]).toEqual(Array(4).fill(undefined));
});

test('channels are separated in file order, each with its own scale and name', () => {
  const g = group([[10, 20, 30], [1, 2, 3]]);
  g.channels = [
    { label: 'I', sensitivity: 5, correction: 2, baseline: 100, unit: 'uV', unitScheme: 'UCUM' },
    { label: 'II', ...mv },
  ];
  const e = decodeGroup(g);
  expect(e.calibrated).toBe(true);
  expect(e.duration).toBeCloseTo(3 / 500, 9);
  expect(e.leads.map(l => l.name)).toEqual(['I', 'II']);
  [0.2, 0.3, 0.4].forEach((v, i) => expect(e.leads[0].values[i]).toBeCloseTo(v, 6));
  expect([...e.leads[1].values]).toEqual([1, 2, 3]);
  // Same samples stored big-endian, and with a padding value.
  expect([...decodeGroup(group([[1, 300]], { littleEndian: false })).leads[0].values]).toEqual([1, 300]);
  expect([...decodeGroup(group([[1, -32768]], { padding: -32768 })).leads[0].values]).toEqual([1, NaN]);
});

test('8-bit and 32-bit samples', () => {
  const one = (interpretation: string, bitsAllocated: number, bytes: number[]) =>
    [...decodeGroup(group([[0]], { interpretation, bitsAllocated, data: Uint8Array.from(bytes) })).leads[0].values];
  expect(one('SB', 8, [255])).toEqual([-1]);
  expect(one('UB', 8, [255, 0])).toEqual([255]); // one padding byte
  expect(one('US', 16, [255, 255])).toEqual([65535]);
  expect(one('SL', 32, [254, 255, 255, 255])).toEqual([-2]);
});

test('not a calibrated voltage: no amplitude claim', () => {
  for (const c of [{ label: 'I' }, { label: 'I', unit: 'mV', unitScheme: 'UCUM' }, { label: 'I', sensitivity: 1 }, { label: 'I', sensitivity: 1, unit: '1', unitScheme: 'UCUM' }]) {
    const e = decodeGroup(group([[7, 8], [1, 2]], { channels: [c, { label: 'II', ...mv }] }));
    expect(e.calibrated).toBe(false);
    expect([...e.leads[0].values]).toEqual([7, 8]);
  }
});

test('nothing is drawn from doubtful data', () => {
  const g = group([[1, 2], [3, 4]]);
  expect(kindOf(() => decodeGroup({ ...g, data: g.data.subarray(0, 6) }))).toBe('damaged');
  expect(kindOf(() => decodeGroup({ ...g, data: new Uint8Array(9) }))).toBe('damaged');
  expect(kindOf(() => decodeGroup({ ...g, channels: g.channels.slice(1) }))).toBe('damaged');
  expect(kindOf(() => decodeGroup({ ...g, frequency: undefined }))).toBe('damaged');
  expect(kindOf(() => decodeGroup({ ...g, interpretation: 'MB', bitsAllocated: 8 }))).toBe('unsupported');
  const pressure = { label: 'ART', sensitivity: 1, unit: 'mm[Hg]', unitScheme: 'UCUM' };
  expect(kindOf(() => decodeGroup({ ...g, channels: [pressure, pressure] }))).toBe('unsupported');
  const mixed = decodeGroup({ ...g, channels: [g.channels[0], pressure] });
  expect([mixed.calibrated, mixed.leads[0].notDrawn, !!mixed.leads[1].notDrawn]).toEqual([true, undefined, true]);
});

test('lead names come from the file, never from the position', () => {
  expect(leadName({ label: 'aVR', source: 'Lead aVR' }, 0)).toBe('aVR');
  expect(leadName({ source: 'Lead V3' }, 0)).toBe('V3');
  expect(leadName({}, 2)).toBe('Channel 3, no lead name');
  expect(leadName({ label: 'I', source: 'Lead II' }, 0)).toBe('I (coded as Lead II)');
});

test('grid: 1 mV is ten small boxes high, 1 s is twenty-five wide, at every size', () => {
  const samples = Array.from({ length: 5000 }, (_, i) => (i === 500 ? 1 : 0));
  const e = decodeGroup(group([samples, samples]));
  for (const width of [300, 1200, 4000]) {
    const l = layoutEcg(e, { width, height: 1000 });
    expect(l.box).toBeGreaterThanOrEqual(4);
    expect(timeToX(1, l)).toBeCloseTo(25 * l.box, 6);
    expect(l.width).toBeCloseTo(250 * l.box, 6);
    l.rows.forEach(r => {
      expect(r.middleY - valueToY(1 + r.middle, r, l)).toBeCloseTo(10 * l.box, 6);
      // The middle line lies on a large grid line, so the grid reads true from it.
      expect((r.middleY / (5 * l.box)) % 1).toBeCloseTo(0, 6);
    });
    expect(l.rows[1].top).toBeCloseTo(l.rows[0].top + l.rows[0].height, 6);
  }
});

test('what an object is, before it is opened', () => {
  const plays = () => true;
  const sc = '1.2.840.10008.5.1.4.1.1.';
  expect(describeItem({ SOPClassUID: `${sc}9.1.1` }, plays)).toMatchObject({ kind: 'ecg', cannotShow: undefined });
  expect(describeItem({ SOPClassUID: `${sc}2` }, plays)).toBeUndefined();
  const us = { SOPClassUID: `${sc}3.1`, NumberOfFrames: 100 };
  expect(describeItem({ ...us, PhotometricInterpretation: 'RGB' }, plays)).toBeUndefined();
  expect(describeItem({ ...us, PhotometricInterpretation: 'YBR_PARTIAL_420' }, plays)?.kind).toBe('video');
  expect(describeItem({ ...us, AvailableTransferSyntaxUID: '1.2.840.10008.1.2.4.100' }, plays)?.cannotShow).toContain('MPEG-2');
  const h265 = { ...us, AvailableTransferSyntaxUID: '1.2.840.10008.1.2.4.107' };
  expect(describeItem(h265, plays)?.cannotShow).toBeUndefined();
  expect(describeItem(h265, () => false)?.cannotShow).toContain('H.265');
  expect(describeOther({ SOPClassUID: `${sc}66` }).name).toBe('Raw data');
  expect(describeOther({ SOPClassUID: `${sc}9.2.1` }).cannotShow).toContain('pressure');
  expect(describeOther({ SOPClassUID: '1.2.3' }).name).toBe('Unknown object');
});

test('video streams: whole MP4 only', () => {
  const box = (type: string, size: number) => join(Uint8Array.from([0, 0, 0, size]), ascii(type), new Uint8Array(size - 8));
  const whole = join(box('ftyp', 16), box('moov', 20), box('mdat', 30));
  expect(kindOf(() => checkVideoStream(join(whole, Uint8Array.from([0])), 'H.264'))).toBe('no error');
  expect(kindOf(() => checkVideoStream(whole.subarray(0, 50), 'H.264'))).toBe('damaged');
  expect(kindOf(() => checkVideoStream(join(box('ftyp', 16), box('mdat', 30)), 'H.264'))).toBe('damaged');
  expect(kindOf(() => checkVideoStream(new Uint8Array(64), 'H.264'))).toBe('unsupported');
  expect(kindOf(() => checkVideoStream(whole, 'MPEG-2'))).toBe('unsupported');
});
