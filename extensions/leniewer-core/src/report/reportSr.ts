import dcmjs from 'dcmjs';
import { dicomDate, dicomTime, tzOffset } from '../keyImages/kos';
import { pictureKey } from '../keyImages/frames';
import type { Finding } from '../findings/findings';
import type { ReportImage } from './collect';
import type { Held } from './status';

/**
 * The report as a DICOM Basic Text SR following TID 2000 "Basic Diagnostic
 * Imaging Report", so any PACS, RIS or viewer that reads SR can show it:
 *
 *   Diagnostic imaging report (18748-4, LN)
 *     Findings (121070, DCM)
 *       Finding (121071): the reader's findings text
 *       Finding (121071): one per measurement, INFERRED FROM its image
 *     Impressions (121072, DCM)
 *       Impression (121073): the reader's impression text
 *     Key images (121180, DCM)
 *       IMAGE: one per key image
 *
 * Verification stays UNVERIFIED: Leniewer has no signing workflow yet, so a
 * "final" report is COMPLETE but not legally verified.
 */
export const BASIC_TEXT_SR = '1.2.840.10008.5.1.4.1.1.88.11';
export const REPORT_SERIES_DESCRIPTION = 'Report (Leniewer)';
const code = (CodeValue: string, CodingSchemeDesignator: string, CodeMeaning: string) => ({
  CodeValue,
  CodingSchemeDesignator,
  CodeMeaning,
});
const TITLE = code('18748-4', 'LN', 'Diagnostic imaging report');
const FINDINGS = code('121070', 'DCM', 'Findings');
const FINDING = code('121071', 'DCM', 'Finding');
const IMPRESSIONS = code('121072', 'DCM', 'Impressions');
const IMPRESSION = code('121073', 'DCM', 'Impression');
const KEY_IMAGES = code('121180', 'DCM', 'Key Images');

export interface ReportContent {
  findings: string;
  impression: string;
  final: boolean;
  measurements: Finding[];
  keyImages: ReportImage[];
}

type Ref = { seriesInstanceUid: string; sopInstanceUid: string; sopClassUid?: string; frameNumber?: number };

const imageItem = (r: Ref, relationship: string) => ({
  RelationshipType: relationship,
  ValueType: 'IMAGE',
  ReferencedSOPSequence: [
    {
      ReferencedSOPClassUID: r.sopClassUid,
      ReferencedSOPInstanceUID: r.sopInstanceUid,
      ...(r.frameNumber ? { ReferencedFrameNumber: r.frameNumber } : {}),
    },
  ],
});

const textItem = (concept: object, value: string, children?: object[]) => ({
  RelationshipType: 'CONTAINS',
  ValueType: 'TEXT',
  ConceptNameCodeSequence: [concept],
  TextValue: value,
  ...(children?.length ? { ContentSequence: children } : {}),
});

const container = (concept: object, items: object[]) => ({
  RelationshipType: 'CONTAINS',
  ValueType: 'CONTAINER',
  ConceptNameCodeSequence: [concept],
  ContinuityOfContent: 'SEPARATE',
  ContentSequence: items,
});

/** "Length: 23.4 mm (Se 2 · Im 45)", with the reader's label first when set. An arrow has words only: "Arrow: nodule". */
export const measurementText = (m: Finding) => {
  const value = m.values.join(' · ');
  return `${value && m.label ? `${m.label}, ` : ''}${m.tool}: ${value || m.label}${m.where ? ` (${m.where})` : ''}`;
};

export function buildReportSr(
  study: Record<string, any>,
  content: ReportContent,
  options: { now?: Date; uid?: () => string } = {}
) {
  const now = options.now ?? new Date();
  const uid = options.uid ?? (() => dcmjs.data.DicomMetaDictionary.uid());
  const SOPInstanceUID = uid();
  const { measurements, keyImages } = content;

  const findings = [
    ...(content.findings.trim() ? [textItem(FINDING, content.findings.trim())] : []),
    ...measurements.map(m => textItem(FINDING, measurementText(m), [imageItem(m as Ref, 'INFERRED FROM')])),
  ];
  const sections = [
    ...(findings.length ? [container(FINDINGS, findings)] : []),
    ...(content.impression.trim() ? [container(IMPRESSIONS, [textItem(IMPRESSION, content.impression.trim())])] : []),
    ...(keyImages.length ? [container(KEY_IMAGES, keyImages.map(k => imageItem(k, 'CONTAINS')))] : []),
  ];

  // Evidence: every image the report points at, grouped by series.
  const bySeries = new Map<string, Ref[]>();
  [...(measurements as Ref[]), ...keyImages].forEach(r => {
    const list = bySeries.get(r.seriesInstanceUid) ?? [];
    if (!list.some(x => x.sopInstanceUid === r.sopInstanceUid)) list.push(r);
    bySeries.set(r.seriesInstanceUid, list);
  });

  return {
    _meta: { TransferSyntaxUID: { Value: ['1.2.840.10008.1.2.1'] } },
    SpecificCharacterSet: 'ISO_IR 192',
    SOPClassUID: BASIC_TEXT_SR,
    SOPInstanceUID,
    InstanceCreationDate: dicomDate(now),
    InstanceCreationTime: dicomTime(now),
    TimezoneOffsetFromUTC: tzOffset(now),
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
    Modality: 'SR',
    SeriesInstanceUID: uid(),
    SeriesNumber: 9901,
    SeriesDescription: REPORT_SERIES_DESCRIPTION,
    ReferencedPerformedProcedureStepSequence: [],
    Manufacturer: 'Leniewer',
    InstanceNumber: 1,
    ContentDate: dicomDate(now),
    ContentTime: dicomTime(now),
    CompletionFlag: content.final ? 'COMPLETE' : 'PARTIAL',
    VerificationFlag: 'UNVERIFIED',
    PreliminaryFlag: content.final ? 'FINAL' : 'PRELIMINARY',
    PerformedProcedureCodeSequence: [],
    ...(bySeries.size
      ? {
          CurrentRequestedProcedureEvidenceSequence: [
            {
              StudyInstanceUID: study.StudyInstanceUID,
              ReferencedSeriesSequence: [...bySeries].map(([SeriesInstanceUID, refs]) => ({
                SeriesInstanceUID,
                ReferencedSOPSequence: refs.map(r => ({
                  ReferencedSOPClassUID: r.sopClassUid,
                  ReferencedSOPInstanceUID: r.sopInstanceUid,
                })),
              })),
            },
          ],
        }
      : {}),
    ValueType: 'CONTAINER',
    ConceptNameCodeSequence: [TITLE],
    ContinuityOfContent: 'SEPARATE',
    ContentTemplateSequence: [{ MappingResource: 'DCMR', TemplateIdentifier: '2000' }],
    ContentSequence: sections,
  };
}

const asArray = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const conceptOf = (item: any) => asArray<any>(item?.ConceptNameCodeSequence)[0]?.CodeValue;

/** A report SR written by Leniewer (other SRs, e.g. measurement reports, are left alone). */
export function isLeniewerReport(instance: any): boolean {
  return (
    instance?.SOPClassUID === BASIC_TEXT_SR &&
    (instance?.SeriesDescription === REPORT_SERIES_DESCRIPTION || instance?.Manufacturer === 'Leniewer') &&
    conceptOf(instance) === TITLE.CodeValue
  );
}

/** What a report SR holds: the text, whether it is final, and its measurement lines and key images, which are live data here. */
export function readReportSr(instance: any): { findings: string; impression: string; final: boolean } & Held {
  const items = (section: string) =>
    asArray<any>(instance?.ContentSequence)
      .filter(s => conceptOf(s) === section)
      .flatMap(s => asArray<any>(s.ContentSequence));
  // A measurement line points at its image, the reader's text at none.
  const texts = (section: string, concept: string, measured = false) =>
    items(section)
      .filter(i => i.ValueType === 'TEXT' && conceptOf(i) === concept && !!asArray(i.ContentSequence).length === measured)
      .map(i => String(i.TextValue ?? ''));
  return {
    findings: texts(FINDINGS.CodeValue, FINDING.CodeValue).join('\n\n'),
    impression: texts(IMPRESSIONS.CodeValue, IMPRESSION.CodeValue).join('\n\n'),
    final: instance?.PreliminaryFlag === 'FINAL' || instance?.CompletionFlag === 'COMPLETE',
    lines: texts(FINDINGS.CodeValue, FINDING.CodeValue, true),
    images: items(KEY_IMAGES.CodeValue)
      .flatMap(i => asArray<any>(i.ReferencedSOPSequence))
      .map(r => pictureKey(r.ReferencedSOPInstanceUID, Number(asArray(r.ReferencedFrameNumber)[0]) || undefined)),
  };
}
