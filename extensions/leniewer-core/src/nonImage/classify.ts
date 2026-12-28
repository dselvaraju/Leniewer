import { canDecode, isPressureUnit, PRESSURE_REASON } from './data/ecg';
import { cannotPlay, videoFormat } from './data/video';

/**
 * What a non-image object is, from its metadata alone, and whether Leniewer
 * can show it. Used before anything is opened (series list) and to choose the
 * view. Takes the engine's naturalised instance.
 */
export type ItemKind = 'ecg' | 'pdf' | 'video' | 'other';

export type ItemInfo = {
  kind: ItemKind;
  /** What the reader calls it. */
  name: string;
  /** Set when it is already known that it cannot be shown: the reason, in plain words. */
  cannotShow?: string;
  /** The reason found on opening, for the series list. */
  notice?: string;
};

const SC = '1.2.840.10008.5.1.4.1.1.';

const ECG: Record<string, string> = {
  [`${SC}9.1.1`]: '12-lead ECG',
  [`${SC}9.1.2`]: 'ECG recording',
  [`${SC}9.1.3`]: 'Ambulatory ECG',
  [`${SC}9.1.4`]: 'ECG recording',
};

/** By SOP class, or by a family of them (longest match wins). */
const NOT_SHOWN: Record<string, string> = {
  [`${SC}9.2.1`]: 'Pressure recording',
  [`${SC}9.3.1`]: 'Electrophysiology recording',
  [`${SC}9.4`]: 'Sound recording',
  [`${SC}9.5`]: 'Arterial pulse recording',
  [`${SC}9.6`]: 'Respiratory recording',
  [`${SC}9.7.1`]: 'EEG recording',
  [`${SC}9.7.2`]: 'EMG recording',
  [`${SC}9.7.3`]: 'Eye movement recording',
  [`${SC}9.7.4`]: 'Sleep EEG recording',
  [`${SC}9.8`]: 'Body position recording',
  [`${SC}104.2`]: 'Clinical document (CDA)',
  [`${SC}104.3`]: '3D model',
  [`${SC}104.4`]: '3D model',
  [`${SC}104.5`]: '3D model',
  [`${SC}66`]: 'Raw data',
  [`${SC}66.1`]: 'Image registration',
  [`${SC}66.2`]: 'Image registration',
  [`${SC}66.3`]: 'Image registration',
  [`${SC}66.4`]: 'Segmentation',
  [`${SC}66.5`]: 'Surface model',
  [`${SC}66.6`]: 'Nerve tract model',
  [`${SC}11`]: 'Presentation state',
  [`${SC}88`]: 'Structured report',
  [`${SC}481.3`]: 'Radiotherapy structures',
  [`${SC}481`]: 'Radiotherapy data',
};

function nameOf(sop: string): string | undefined {
  const parts = sop.split('.');
  for (; parts.length; parts.pop()) if (NOT_SHOWN[parts.join('.')]) return NOT_SHOWN[parts.join('.')];
  return undefined;
}

const PDF = `${SC}104.1`;
const first = (v: any) => (Array.isArray(v) ? v[0] : v);
const list = (v: any): any[] => (Array.isArray(v) ? v : v ? [v] : []);

const transferSyntaxOf = (i: any): string | undefined =>
  first(i?.AvailableTransferSyntaxUID) || first(i?.TransferSyntaxUID) || undefined;

/**
 * Many archives leave the transfer syntax out of the metadata. DICOM reserves
 * YBR_PARTIAL_420 for MPEG video, so it tells a clip from an ordinary
 * multi-frame image of the same SOP class.
 */
export function isVideo(instance: any): boolean {
  const ts = transferSyntaxOf(instance);
  return ts ? !!videoFormat(ts) : first(instance?.PhotometricInterpretation) === 'YBR_PARTIAL_420';
}

/** Why a clip in this format will not play here; undefined when it may. */
export function videoCannotShow(transferSyntax: string | undefined, canPlay: (mime: string) => boolean) {
  const format = videoFormat(transferSyntax);
  if (format === 'MPEG-2') return cannotPlay(format);
  if (format === 'H.265' && !canPlay('video/mp4; codecs="hvc1.1.6.L93.B0"')) return cannotPlay(format);
  return undefined;
}

function ecgCannotShow(instance: any): string | undefined {
  const groups = list(instance?.WaveformSequence);
  if (!groups.length) return undefined; // the archive sent short metadata: find out on opening
  const readable = groups.some(g => {
    const units = list(g.ChannelDefinitionSequence).map(c => first(c.ChannelSensitivityUnitsSequence)?.CodeValue);
    if (units.length && units.every(isPressureUnit)) return false;
    const [format, bits] = [first(g.WaveformSampleInterpretation), Number(first(g.WaveformBitsAllocated))];
    return !format || !bits || canDecode(format, bits);
  });
  if (readable) return undefined;
  const units = groups.flatMap(g => list(g.ChannelDefinitionSequence)).map(c => first(c.ChannelSensitivityUnitsSequence)?.CodeValue);
  return units.every(isPressureUnit) ? PRESSURE_REASON : 'Its samples are stored in a format Leniewer does not read.';
}

/** An ECG, PDF or video; undefined for anything else. */
export function describeItem(instance: any, canPlay: (mime: string) => boolean): ItemInfo | undefined {
  const sop = String(first(instance?.SOPClassUID) ?? '');
  if (ECG[sop]) return { kind: 'ecg', name: ECG[sop], cannotShow: ecgCannotShow(instance) };
  if (sop === PDF) {
    const mime = String(first(instance.MIMETypeOfEncapsulatedDocument) ?? 'application/pdf').trim();
    return {
      kind: 'pdf',
      name: 'PDF document',
      cannotShow: /^application\/(x-)?pdf$/i.test(mime) ? undefined : 'It is not a PDF, although it is filed as one.',
    };
  }
  if (isVideo(instance)) {
    return { kind: 'video', name: 'Video clip', cannotShow: videoCannotShow(transferSyntaxOf(instance), canPlay) };
  }
  return undefined;
}

/** For objects no view takes: always says it cannot be shown. */
export function describeOther(instance: any): ItemInfo {
  const sop = String(first(instance?.SOPClassUID) ?? '');
  const name = nameOf(sop);
  // The overlay handlers pass these on only when they do not name their images.
  const orphan = sop === `${SC}66.4` || sop === `${SC}481.3`;
  return {
    kind: 'other',
    name: name ?? 'Unknown object',
    cannotShow:
      sop === `${SC}9.2.1`
        ? PRESSURE_REASON
        : orphan
          ? 'It does not say which images it belongs to, so it cannot be laid over them.'
          : name
            ? 'Leniewer has no view for this kind of data.'
            : 'Leniewer does not know this kind of data.',
  };
}

/** SOP classes describeItem always takes; video hides in ordinary image classes too. */
export const NON_IMAGE_SOP_CLASSES = [...Object.keys(ECG), PDF];
