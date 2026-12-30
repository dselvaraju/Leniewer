import dcmjs from 'dcmjs';

/**
 * DICOM Key Object Selection (KOS) documents for key images, so flags made
 * here are saved in the archive and shown on any workstation (and in other
 * viewers that read KOS).
 *
 * Built as a naturalized dcmjs dataset that the DICOMweb data source stores
 * with STOW-RS. Content follows TID 2010 "Key Object Selection" with the
 * document title (113000, DCM, "Of Interest").
 */
export const KOS_SOP_CLASS_UID = '1.2.840.10008.5.1.4.1.1.88.59';
export const KOS_SERIES_DESCRIPTION = 'Key images (Leniewer)';
const EXPLICIT_VR_LITTLE_ENDIAN = '1.2.840.10008.1.2.1';
/** Leniewer's own identity in the file meta of objects it writes. */
const IMPLEMENTATION_CLASS_UID = '2.25.276132433943070198073283249266506175057';
const IMPLEMENTATION_VERSION_NAME = 'LENIEWER-0.1';
const TITLE = { CodeValue: '113000', CodingSchemeDesignator: 'DCM', CodeMeaning: 'Of Interest' };

/** One flagged image, as the KOS needs it. */
export interface KosReference {
  seriesInstanceUid: string;
  sopInstanceUid: string;
  sopClassUid: string;
  /** 1-based frame, for multi-frame instances only. */
  frameNumber?: number;
}

/** Study and patient attributes copied from any image of the study. */
export interface KosStudy {
  StudyInstanceUID: string;
  PatientName?: unknown;
  PatientID?: string;
  IssuerOfPatientID?: string;
  PatientBirthDate?: string;
  PatientSex?: string;
  StudyDate?: string;
  StudyTime?: string;
  StudyID?: string;
  AccessionNumber?: string;
  ReferringPhysicianName?: unknown;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
export const dicomDate = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
export const dicomTime = (d: Date) => `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
/** Local offset as DICOM wants it, e.g. +0530 or -0800. */
export const tzOffset = (d: Date) => {
  const m = -d.getTimezoneOffset();
  return `${m >= 0 ? '+' : '-'}${pad(Math.floor(Math.abs(m) / 60))}${pad(Math.abs(m) % 60)}`;
};

export function buildKeyObjectSelection(
  study: KosStudy,
  refs: KosReference[],
  options: { now?: Date; uid?: () => string; seriesNumber?: number } = {}
) {
  const now = options.now ?? new Date();
  const uid = options.uid ?? (() => dcmjs.data.DicomMetaDictionary.uid());
  const SOPInstanceUID = uid();

  const bySeries = new Map<string, KosReference[]>();
  refs.forEach(r => bySeries.set(r.seriesInstanceUid, [...(bySeries.get(r.seriesInstanceUid) ?? []), r]));

  const sopRef = (r: KosReference) => ({
    ReferencedSOPClassUID: r.sopClassUid,
    ReferencedSOPInstanceUID: r.sopInstanceUid,
    ...(r.frameNumber ? { ReferencedFrameNumber: r.frameNumber } : {}),
  });

  return {
    _meta: { TransferSyntaxUID: { Value: [EXPLICIT_VR_LITTLE_ENDIAN] } },
    SpecificCharacterSet: 'ISO_IR 192',
    SOPClassUID: KOS_SOP_CLASS_UID,
    SOPInstanceUID,
    InstanceCreationDate: dicomDate(now),
    InstanceCreationTime: dicomTime(now),
    TimezoneOffsetFromUTC: tzOffset(now),
    // Patient and study: same as the images, so the archive files it in the same study.
    PatientName: study.PatientName ?? '',
    PatientID: study.PatientID ?? '',
    ...(study.IssuerOfPatientID ? { IssuerOfPatientID: study.IssuerOfPatientID } : {}),
    PatientBirthDate: study.PatientBirthDate ?? '',
    PatientSex: study.PatientSex ?? '',
    StudyInstanceUID: study.StudyInstanceUID,
    StudyDate: study.StudyDate ?? '',
    StudyTime: study.StudyTime ?? '',
    StudyID: study.StudyID ?? '',
    AccessionNumber: study.AccessionNumber ?? '',
    ReferringPhysicianName: study.ReferringPhysicianName ?? '',
    // Key Object Document series
    Modality: 'KO',
    SeriesInstanceUID: uid(),
    SeriesNumber: options.seriesNumber ?? 9900,
    SeriesDescription: KOS_SERIES_DESCRIPTION,
    ReferencedPerformedProcedureStepSequence: [],
    Manufacturer: 'Leniewer',
    InstanceNumber: 1,
    ContentDate: dicomDate(now),
    ContentTime: dicomTime(now),
    CurrentRequestedProcedureEvidenceSequence: [
      {
        StudyInstanceUID: study.StudyInstanceUID,
        ReferencedSeriesSequence: [...bySeries].map(([SeriesInstanceUID, list]) => ({
          SeriesInstanceUID,
          ReferencedSOPSequence: list.map(sopRef),
        })),
      },
    ],
    // SR document content: the root container and one IMAGE item per key image.
    ValueType: 'CONTAINER',
    ConceptNameCodeSequence: [TITLE],
    ContinuityOfContent: 'SEPARATE',
    ContentTemplateSequence: [{ MappingResource: 'DCMR', TemplateIdentifier: '2010' }],
    ContentSequence: refs.map(r => ({
      RelationshipType: 'CONTAINS',
      ValueType: 'IMAGE',
      ReferencedSOPSequence: [sopRef(r)],
    })),
  };
}

/** Part 10 bytes for STOW-RS, with Leniewer's file meta (any object Leniewer writes). */
export function toPart10(dataset: { _meta: any; SOPClassUID: string; SOPInstanceUID: string } & Record<string, any>): ArrayBuffer {
  const { DicomMetaDictionary, DicomDict } = dcmjs.data;
  const { _meta, ...body } = dataset;
  const meta = DicomMetaDictionary.denaturalizeDataset({
    FileMetaInformationVersion: new Uint8Array([0, 1]).buffer,
    MediaStorageSOPClassUID: body.SOPClassUID,
    MediaStorageSOPInstanceUID: body.SOPInstanceUID,
    TransferSyntaxUID: _meta.TransferSyntaxUID.Value[0],
    ImplementationClassUID: IMPLEMENTATION_CLASS_UID,
    ImplementationVersionName: IMPLEMENTATION_VERSION_NAME,
  });
  const dict = new DicomDict(meta);
  dict.dict = DicomMetaDictionary.denaturalizeDataset(body);
  return dict.write({ allowInvalidVRLength: false });
}

const asArray = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

/** True for a KOS whose title is "Of Interest" (key images, as opposed to e.g. rejection notes). */
export function isKeyImageKos(instance: any): boolean {
  if (instance?.SOPClassUID !== KOS_SOP_CLASS_UID) return false;
  const title = asArray<any>(instance.ConceptNameCodeSequence)[0];
  // Some archives drop the title from metadata; treat a KOS without one as key images.
  return !title || (title.CodeValue === TITLE.CodeValue && title.CodingSchemeDesignator === 'DCM');
}

/** The images a KOS selects, with series UIDs taken from its evidence sequence. */
export function readKeyObjectSelection(instance: any): KosReference[] {
  const seriesOf = new Map<string, string>();
  asArray<any>(instance.CurrentRequestedProcedureEvidenceSequence).forEach(st =>
    asArray<any>(st.ReferencedSeriesSequence).forEach(se =>
      asArray<any>(se.ReferencedSOPSequence).forEach(s => seriesOf.set(s.ReferencedSOPInstanceUID, se.SeriesInstanceUID))
    )
  );
  const out: KosReference[] = [];
  asArray<any>(instance.ContentSequence)
    .filter(item => item.ValueType === 'IMAGE')
    .forEach(item =>
      asArray<any>(item.ReferencedSOPSequence).forEach(s => {
        const frame = asArray<number>(s.ReferencedFrameNumber)[0];
        out.push({
          seriesInstanceUid: seriesOf.get(s.ReferencedSOPInstanceUID) ?? '',
          sopInstanceUid: s.ReferencedSOPInstanceUID,
          sopClassUid: s.ReferencedSOPClassUID,
          ...(frame ? { frameNumber: Number(frame) } : {}),
        });
      })
    );
  return out;
}

/**
 * When a KOS was written, in milliseconds since the epoch (UTC), so documents
 * from workstations in different time zones order correctly. Without
 * TimezoneOffsetFromUTC the time is read as this workstation's local time.
 */
export function kosTime(instance: any): number {
  const date = String(instance.ContentDate ?? instance.InstanceCreationDate ?? '');
  if (!/^\d{8}$/.test(date)) return 0;
  const time = String(instance.ContentTime ?? instance.InstanceCreationTime ?? '').padEnd(6, '0');
  const [y, mo, d] = [date.slice(0, 4), date.slice(4, 6), date.slice(6, 8)].map(Number);
  const [h, mi, se] = [time.slice(0, 2), time.slice(2, 4), time.slice(4, 6)].map(Number);
  const tz = /^([+-])(\d{2})(\d{2})$/.exec(String(instance.TimezoneOffsetFromUTC ?? ''));
  if (!tz) return new Date(y, mo - 1, d, h, mi, se).getTime();
  const offsetMin = (tz[1] === '-' ? -1 : 1) * (Number(tz[2]) * 60 + Number(tz[3]));
  return Date.UTC(y, mo - 1, d, h, mi, se) - offsetMin * 60_000;
}
