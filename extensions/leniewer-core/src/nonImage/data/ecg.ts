import { OpenProblem } from './problem';

/**
 * ECG samples to millivolts and seconds. Pure functions: no DICOM parser, no
 * screen. Reference: DICOM PS3.3 C.10.9 (Waveform Module).
 */

/** Numbers are undefined when the file has no such attribute, and NaN when it has one that cannot be read. */
export type RawChannel = {
  /** Channel Label (003A,0203). */
  label?: string;
  /** Channel Source, coded name (003A,0208). */
  source?: string;
  sensitivity?: number;
  unit?: string;
  unitScheme?: string;
  correction?: number;
  baseline?: number;
  /** Channel Time Skew (003A,0214) in seconds and Channel Sample Skew (003A,0215) in samples. */
  timeSkew?: number;
  sampleSkew?: number;
};

export type RawGroup = {
  label?: string;
  channelCount: number;
  sampleCount: number;
  frequency?: number;
  bitsAllocated: number;
  interpretation: string;
  littleEndian: boolean;
  padding?: number;
  data: Uint8Array;
  channels: RawChannel[];
};

export type EcgLead = {
  name: string;
  /** mV when the group is calibrated, stored sample values otherwise; NaN where the file has no sample. */
  values: Float32Array;
  min: number;
  max: number;
  /** Set for a channel that is listed but not drawn, with the reason. */
  notDrawn?: string;
};

export type EcgGroup = {
  label?: string;
  calibrated: boolean;
  frequency: number;
  sampleCount: number;
  duration: number;
  leads: EcgLead[];
  /** Some channel was sampled at another moment than the rest; the traces are drawn without that offset. */
  skewed: boolean;
};

/** One DICOM decimal string; NaN when it is not exactly one plain number. */
export const parseDecimal = (s = ''): number =>
  /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s.trim()) ? Number(s) : NaN;

const TO_MV: Record<string, number> = { V: 1000, mV: 1, uV: 0.001, 'µV': 0.001, 'μV': 0.001, nV: 1e-6 };
const PRESSURE = /^(k|h|m)?(mm\[Hg\]|m\[Hg\]|Pa|bar|cm\[H2O\]|m\[H2O\])$/i;

type Reader = (view: DataView, offset: number, littleEndian: boolean) => number;
const READERS: Record<string, { bits: number; read: Reader }> = {
  SB: { bits: 8, read: (v, o) => v.getInt8(o) },
  UB: { bits: 8, read: (v, o) => v.getUint8(o) },
  SS: { bits: 16, read: (v, o, le) => v.getInt16(o, le) },
  US: { bits: 16, read: (v, o, le) => v.getUint16(o, le) },
  SL: { bits: 32, read: (v, o, le) => v.getInt32(o, le) },
  UL: { bits: 32, read: (v, o, le) => v.getUint32(o, le) },
};

/** Whether samples of this format are ones we decode (companded MB and AB are not). */
export const canDecode = (interpretation?: string, bits?: number) =>
  !!interpretation && READERS[interpretation]?.bits === bits;

/** Millivolts per unit, for a voltage unit written in UCUM; undefined for anything else. */
export const millivoltsPer = (unit?: string, scheme?: string): number | undefined =>
  scheme === 'UCUM' && unit ? TO_MV[unit] : undefined;

export const isPressureUnit = (unit?: string) => PRESSURE.test(unit ?? '');

const isScale = (n?: number) => !!n && Number.isFinite(n);

/** Only a correction factor or baseline that is absent has a default; one that is there must be usable. */
const isCalibrated = (c: RawChannel) =>
  isScale(c.sensitivity) &&
  (c.correction === undefined || isScale(c.correction)) &&
  (c.baseline === undefined || Number.isFinite(c.baseline)) &&
  millivoltsPer(c.unit, c.unitScheme) !== undefined;

const STANDARD = /^(?:lead\s+)?(III|II|I|aVR|aVL|aVF|V[1-9]R?)(?=$|[\s,(])(.*)$/i;
/** Words after a lead name that say it is not that lead as usually recorded. */
const CHANGED = /inver|revers|negat|flip|opposite|posterior|right|[-−]/i;
/** The lead a text names, in one spelling. Text that names no standard lead stands for itself. */
function sameLead(s: string): string {
  const text = s.trim();
  const m = STANDARD.exec(text);
  return (m && !CHANGED.test(m[2]) ? m[1] : text.replace(/^lead\s+/i, '').replace(/\s+/g, ' ')).toUpperCase();
}

/** The file's own name for a channel. Never a guess: a nameless channel says so. */
export function leadName(c: RawChannel, index: number): string {
  const label = c.label?.trim();
  const source = c.source?.trim();
  if (!label && !source) return `Channel ${index + 1}, no lead name`;
  if (!label) return source!.replace(/^lead\s+/i, '');
  // The file says two things: show both rather than pick one.
  return source && sameLead(label) !== sameLead(source) ? `${label} (coded as ${source})` : label;
}

/** Sample x sensitivity x correction factor, plus baseline, in mV. */
export const toMillivolts = (sample: number, c: RawChannel) =>
  (sample * c.sensitivity! * (c.correction ?? 1) + (c.baseline ?? 0)) * millivoltsPer(c.unit, c.unitScheme)!;

/** Checks a recording group and converts every channel. Throws instead of drawing something false. */
export function decodeGroup(g: RawGroup): EcgGroup {
  if (!canDecode(g.interpretation, g.bitsAllocated)) {
    throw new OpenProblem('unsupported', 'Its samples are stored in a format Leniewer does not read.');
  }
  const bytes = g.bitsAllocated / 8;
  const expected = g.channelCount * g.sampleCount * bytes;
  const padded = expected % 2 === 1 && g.data.length === expected + 1;
  if (!expected || (g.data.length !== expected && !padded)) {
    throw new OpenProblem('damaged', 'The recording does not hold the number of samples it says it does.');
  }
  if (g.channels.length !== g.channelCount) {
    throw new OpenProblem('damaged', 'The list of leads does not match the recording.');
  }
  if (!g.frequency || !(g.frequency > 0) || !Number.isFinite(g.frequency)) {
    throw new OpenProblem('damaged', 'The file does not say how fast the recording was sampled.');
  }
  const pressure = g.channels.map(c => isPressureUnit(c.unit));
  if (pressure.every(Boolean)) throw new OpenProblem('unsupported', PRESSURE_REASON);
  // One amplitude grid for all traces, so all of them must be calibrated voltages.
  const calibrated = g.channels.every((c, i) => pressure[i] || isCalibrated(c));

  const { read } = READERS[g.interpretation];
  const view = new DataView(g.data.buffer, g.data.byteOffset, g.data.byteLength);
  const leads = g.channels.map((c, i): EcgLead => {
    const name = leadName(c, i);
    if (pressure[i]) {
      return { name, values: new Float32Array(0), min: 0, max: 0, notDrawn: 'Pressure channel, not shown' };
    }
    const values = new Float32Array(g.sampleCount);
    let min = Infinity;
    let max = -Infinity;
    for (let s = 0; s < g.sampleCount; s++) {
      const sample = read(view, (s * g.channelCount + i) * bytes, g.littleEndian);
      const v = sample === g.padding ? NaN : calibrated ? toMillivolts(sample, c) : sample;
      values[s] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    if (min > max) return { name, values, min: 0, max: 0, notDrawn: 'No samples recorded' };
    return { name, values, min, max };
  });
  return {
    label: g.label,
    calibrated,
    frequency: g.frequency,
    sampleCount: g.sampleCount,
    duration: g.sampleCount / g.frequency,
    leads,
    skewed: g.channels.some((c, i) => !pressure[i] && (!!c.timeSkew || !!c.sampleSkew || Number.isNaN(c.timeSkew) || Number.isNaN(c.sampleSkew))),
  };
}

export const PRESSURE_REASON = 'It is a pressure recording, and Leniewer shows only ECG recordings.';
