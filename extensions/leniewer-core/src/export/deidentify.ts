import dcmjs from 'dcmjs';

/**
 * De-identification for exports, following the DICOM PS3.15 Annex E Basic
 * Application Level Confidentiality Profile with the Retain Patient
 * Characteristics option (sex, age, size and weight stay, as they matter for
 * reading). Dates can be kept (Retain Longitudinal Temporal Information, full
 * dates). Works on dcmjs's denaturalized dictionaries (tag → { vr, Value }).
 *
 * Two layers:
 * 1. Named attributes from Table E.1-1 (the dcmjs anonymizer list, mapped to
 *    tags, plus the Table E.1-1 entries whose dcmjs keywords no longer resolve).
 * 2. Generic nets that catch anything the list misses, at any depth: private
 *    tags, every person name, every date and time (unless dates are kept), SR
 *    content, observer and participant sequences, clinical-trial attributes,
 *    overlays, curves and digital signatures.
 *
 * Burned-in text in the pixels is not removed: the dialog warns when a series
 * may have it.
 */
type Dict = Record<string, { vr: string; Value?: any[] }>;

/** Removed (X). Table E.1-1, from dcmjs's anonymizer keyword list. */
const TABLE_E1_DCMJS = [
  '00080050', // AccessionNumber
  '0008103E', // SeriesDescription
  '00080090', // ReferringPhysicianName
  '00100030', // PatientBirthDate
  '00120030', // ClinicalTrialSiteID
  '00120031', // ClinicalTrialSiteName
  '00120040', // ClinicalTrialSubjectID
  '00120042', // ClinicalTrialSubjectReadingID
  '00120050', // ClinicalTrialTimePointID
  '00120051', // ClinicalTrialTimePointDescription
  '00180010', // ContrastBolusAgent
  '00200010', // StudyID
  '00080080', // InstitutionName
  '00080081', // InstitutionAddress
  '00080092', // ReferringPhysicianAddress
  '00080201', // TimezoneOffsetFromUTC
  '00081010', // StationName
  '00081030', // StudyDescription
  '00081040', // InstitutionalDepartmentName
  '00081050', // PerformingPhysicianName
  '00082111', // DerivationDescription
  '00100021', // IssuerOfPatientID
  '00100032', // PatientBirthTime
  '00101000', // OtherPatientIDs
  '00101001', // OtherPatientNames
  '00101005', // PatientBirthName
  '00101040', // PatientAddress
  '00101060', // PatientMotherBirthName
  '00101080', // MilitaryRank
  '00101081', // BranchOfService
  '00101090', // MedicalRecordLocator
  '00102000', // MedicalAlerts
  '00102150', // CountryOfResidence
  '00102152', // RegionOfResidence
  '00102160', // EthnicGroup
  '00102180', // Occupation
  '001021A0', // SmokingStatus
  '001021B0', // AdditionalPatientHistory
  '001021C0', // PregnancyStatus
  '001021D0', // LastMenstrualDate
  '001021F0', // PatientReligiousPreference
  '00102203', // PatientSexNeutered
  '00102297', // ResponsiblePerson
  '00102299', // ResponsibleOrganization
  '00104000', // PatientComments
  '00181000', // DeviceSerialNumber
  '00181004', // PlateID
  '00181005', // GeneratorID
  '00181007', // CassetteID
  '00181008', // GantryID
  '00181030', // ProtocolName
  '00181400', // AcquisitionDeviceProcessingDescription
  '0018700A', // DetectorID
  '00189424', // AcquisitionProtocolDescription
  '0018A003', // ContributionDescription
  '00204000', // ImageComments
  '00321032', // RequestingPhysician
  '00321033', // RequestingService
  '00321060', // RequestedProcedureDescription
  '00321070', // RequestedContrastAgent
  '00380010', // AdmissionID
  '00380050', // SpecialNeeds
  '00380060', // ServiceEpisodeID
  '00380062', // ServiceEpisodeDescription
  '00380300', // CurrentPatientLocation
  '00380400', // PatientInstitutionResidence
  '00380500', // PatientState
  '00384000', // VisitComments
  '00400006', // ScheduledPerformingPhysicianName
  '00400010', // ScheduledStationName
  '00400012', // PreMedication
  '00400242', // PerformedStationName
  '00400243', // PerformedLocation
  '00401004', // PatientTransportArrangements
  '00401005', // RequestedProcedureLocation
  '00401010', // NamesOfIntendedRecipientsOfResults
  '00401102', // PersonAddress
  '00401103', // PersonTelephoneNumbers
  '00401400', // RequestedProcedureComments
  '00402008', // OrderEnteredBy
  '00402009', // OrderEntererLocation
  '00402010', // OrderCallbackPhoneNumber
  '00402400', // ImagingServiceRequestComments
  '00404035', // ActualHumanPerformersSequence
  '0040A027', // VerifyingOrganization
  '0040A075', // VerifyingObserverName
  '0040A078', // AuthorObserverSequence
  '0040A07A', // ParticipantSequence
  '0040A123', // PersonName
  '60003000', // OverlayData
  '00880200', // IconImageSequence
  '20300020', // TextString
  'FFFCFFFC', // DataSetTrailingPadding
];

/** Table E.1-1 entries whose dcmjs keywords are outdated, by tag. */
const TABLE_E1_EXTRA = [
  '00080094', // Referring Physician's Telephone Numbers
  '00080096', // Referring Physician Identification Sequence
  '00081048', // Physician(s) of Record
  '00081049', // Physician(s) of Record Identification Sequence
  '00081052', // Performing Physician Identification Sequence
  '00081060', // Name of Physician(s) Reading Study
  '00081062', // Physician(s) Reading Study Identification Sequence
  '00081070', // Operators' Name
  '00081072', // Operator Identification Sequence
  '00080082', // Institution Code Sequence
  '00081080', // Admitting Diagnoses Description
  '00081084', // Admitting Diagnoses Code Sequence
  '00081111', // Referenced Performed Procedure Step Sequence
  '00081120', // Referenced Patient Sequence
  '00080092', // Referring Physician's Address
  '00100050', // Patient's Insurance Plan Code Sequence
  '00100101', // Patient's Primary Language Code Sequence
  '00100102', // Patient's Primary Language Modifier Code Sequence
  '00101002', // Other Patient IDs Sequence
  '00101050', // Insurance Plan Identification
  '00102110', // Allergies
  '00102154', // Patient's Telephone Numbers
  '00184000', // Acquisition Comments
  '00203401', // Modifying Device ID
  '00203404', // Modifying Device Manufacturer
  '00203406', // Modified Image Description
  '00284000', // Image Presentation Comments
  '00320012', // Study ID Issuer
  '00321020', // Scheduled Study Location
  '00321021', // Scheduled Study Location AE Title
  '00321030', // Reason for Study
  '00324000', // Study Comments
  '00380004', // Referenced Patient Alias Sequence
  '00380011', // Issuer of Admission ID
  '00380014', // Issuer of Admission ID Sequence
  '0038001E', // Scheduled Patient Institution Residence
  '00380040', // Discharge Diagnosis Description
  '00380061', // Issuer of Service Episode ID
  '00380064', // Issuer of Service Episode ID Sequence
  '00400001', // Scheduled Station AE Title
  '00400007', // Scheduled Procedure Step Description
  '00400011', // Scheduled Procedure Step Location
  '00400241', // Performed Station AE Title
  '00400253', // Performed Procedure Step ID
  '00400254', // Performed Procedure Step Description
  '00400275', // Request Attributes Sequence
  '00400280', // Comments on the Performed Procedure Step
  '00400555', // Acquisition Context Sequence
  '00401001', // Requested Procedure ID
  '00401002', // Reason for the Requested Procedure
  '00401011', // Intended Recipients of Results Identification Sequence
  '00401101', // Person Identification Code Sequence
  '00402001', // Reason for the Imaging Service Request
  '00402016', // Placer Order Number / Imaging Service Request
  '00402017', // Filler Order Number / Imaging Service Request
  '00403001', // Confidentiality Constraint on Patient Data Description
  '00404025', // Scheduled Station Name Code Sequence
  '00404027', // Scheduled Station Geographic Location Code Sequence
  '00404028', // Performed Station Name Code Sequence
  '00404030', // Performed Station Geographic Location Code Sequence
  '00404034', // Scheduled Human Performers Sequence
  '00404036', // Human Performer's Organization
  '00404037', // Human Performer's Name
  '0040A073', // Verifying Observer Sequence
  '0040A07C', // Custodial Organization Sequence
  '0040A088', // Verifying Observer Identification Code Sequence
  '0040A730', // Content Sequence
  '00880904', // Topic Title
  '00880906', // Topic Subject
  '00880910', // Topic Author
  '00880912', // Topic Keywords
  '04000550', // Modified Attributes Sequence
  '04000561', // Original Attributes Sequence
  'FFFAFFFA', // Digital Signatures Sequence
  '00100022', // Type of Patient ID
  '00100024', // Issuer of Patient ID Qualifiers Sequence
  '00101100', // Referenced Patient Photo Sequence
  '00102155', // Patient's Telecom Information
  '00080116', // Responsible Organization
  '0008009C', // Consulting Physician's Name
  '0008009D', // Consulting Physician Identification Sequence
  '00181011', // Hardcopy Creation Device ID
];

const REMOVE = new Set([...TABLE_E1_DCMJS, ...TABLE_E1_EXTRA]);

/** Emptied (Z): Type 2 in their modules, so they stay present but zero-length. */
const EMPTY = new Set([
  '00080050', // Accession Number
  '00200010', // Study ID
  '00080090', // Referring Physician's Name
  '00100030', // Patient's Birth Date
  '00180010', // Contrast/Bolus Agent
  '00700084', // Content Creator's Name
]);

/** Replaced after the walk, so the walk leaves them alone. */
const REPLACED = new Set(['00100010', '00100020']);

/** DA/DT/TM that are coding metadata, not event dates. Kept when dates are removed. */
const NOT_EVENT_DATES = new Set([
  '00080106', // Context Group Version
  '00080107', // Context Group Local Version
]);

/** UIDs that name a class or encoding, not an instance: never remapped. */
const CLASS_UIDS = new Set([
  '00020002', // Media Storage SOP Class UID
  '00020010', // Transfer Syntax UID
  '00020012', // Implementation Class UID
  '00080016', // SOP Class UID
  '0008001A', // Related General SOP Class UID
  '0008001B', // Original Specialized SOP Class UID
  '00080062', // SOP Classes in Study
  '0008010C', // Coding Scheme UID
  '00081150', // Referenced SOP Class UID
  '00041510', // Referenced SOP Class UID in File
  '00041512', // Referenced Transfer Syntax UID in File
  '0018100B', // Manufacturer's Device Class UID
  '0040DB0D', // Template Extension Creator UID
]);

/** File meta attributes that identify the sender. */
const META_REMOVE = ['00020016', '00020017', '00020018', '00020100', '00020102'];

function isNetRemoved(tag: string, group: number) {
  if (group % 2 === 1) return true; // private
  if (group === 0x0012) return true; // clinical trial; Patient Identity Removed is re-added
  if (group === 0x4008) return true; // retired Results / Interpretation
  if (group >= 0x5000 && group <= 0x501e) return true; // retired curves
  if (group >= 0x6000 && group <= 0x601e) {
    const el = tag.slice(4);
    return el === '3000' || el === '4000' || el === '0022'; // overlay data, comments, description
  }
  return false;
}

/** Standard UIDs (transfer syntaxes, SOP classes, coding schemes): never remapped. */
const WELL_KNOWN_UID = '1.2.840.10008.';

export interface DeidentifyOptions {
  /** Pseudonym used as Patient's Name and Patient ID. */
  pseudonym: string;
  keepDates: boolean;
  /** Old UID → new UID, shared across all files of one export so references stay consistent. */
  uidMap: Map<string, string>;
}

const newUid = () => dcmjs.data.DicomMetaDictionary.uid();

function mapUid(value: string, uidMap: Map<string, string>) {
  if (!value || value.startsWith(WELL_KNOWN_UID)) return value;
  let mapped = uidMap.get(value);
  if (!mapped) {
    mapped = newUid();
    uidMap.set(value, mapped);
  }
  return mapped;
}

function walk(dict: Dict, opts: DeidentifyOptions, depth: number) {
  for (const tag of Object.keys(dict)) {
    const el = dict[tag];
    const group = parseInt(tag.slice(0, 4), 16);
    if (depth === 0 && REPLACED.has(tag)) continue;
    if (EMPTY.has(tag) && depth === 0) {
      // Type 2 at the top level: present, zero-length. Nested copies fall through to the nets.
      el.Value = [];
      continue;
    }
    if (REMOVE.has(tag) || isNetRemoved(tag, group)) {
      delete dict[tag];
      continue;
    }
    // Person names anywhere else: removed.
    if (el.vr === 'PN') {
      delete dict[tag];
      continue;
    }
    if (!opts.keepDates && (el.vr === 'DA' || el.vr === 'DT' || el.vr === 'TM') && !NOT_EVENT_DATES.has(tag)) {
      el.Value = [];
      continue;
    }
    if (el.vr === 'UI' && el.Value) {
      if (!CLASS_UIDS.has(tag)) el.Value = el.Value.map((v: string) => mapUid(String(v), opts.uidMap));
      continue;
    }
    if (el.vr === 'SQ' && el.Value) {
      el.Value.forEach((item: Dict) => walk(item, opts, depth + 1));
    }
  }
}

export function deidentifyDict(dict: Dict, meta: Dict, opts: DeidentifyOptions) {
  walk(dict, opts, 0);
  dict['00100010'] = { vr: 'PN', Value: [{ Alphabetic: opts.pseudonym }] };
  dict['00100020'] = { vr: 'LO', Value: [opts.pseudonym] };
  dict['00120062'] = { vr: 'CS', Value: ['YES'] }; // Patient Identity Removed
  dict['00120063'] = {
    vr: 'LO',
    // LO: at most 64 characters.
    Value: [`Leniewer: PS3.15 Basic, characteristics kept${opts.keepDates ? ', dates kept' : ''}`],
  };
  const code = (value: string, meaning: string) => ({
    '00080100': { vr: 'SH', Value: [value] },
    '00080102': { vr: 'SH', Value: ['DCM'] },
    '00080104': { vr: 'LO', Value: [meaning] },
  });
  dict['00120064'] = {
    vr: 'SQ',
    Value: [
      code('113100', 'Basic Application Confidentiality Profile'),
      code('113108', 'Retain Patient Characteristics Option'),
      ...(opts.keepDates ? [code('113106', 'Retain Longitudinal Temporal Information Full Dates Option')] : []),
    ],
  };
  for (const tag of META_REMOVE) delete meta[tag];
  // File meta: the instance UID follows the dataset.
  if (meta['00020003']?.Value) {
    meta['00020003'].Value = meta['00020003'].Value.map((v: string) => mapUid(String(v), opts.uidMap));
  }
}

/** Reads a Part 10 file, de-identifies it and writes it back. */
export function deidentifyPart10(buffer: ArrayBuffer, opts: DeidentifyOptions): ArrayBuffer {
  const { DicomMessage } = dcmjs.data;
  const file = DicomMessage.readFile(buffer, { untilTag: undefined, includeUntilTagValue: false });
  deidentifyDict(file.dict, file.meta, opts);
  return file.write({ allowInvalidVRLength: true });
}

/** Modalities and flags that often carry burned-in patient details in the pixels. */
export function mayHaveBurnedInText(instance: any) {
  const flag = String(instance?.BurnedInAnnotation ?? '').toUpperCase();
  if (flag === 'YES') return true;
  if (flag === 'NO') return false;
  return ['US', 'SC', 'XC', 'OT', 'ES', 'GM', 'SM', 'DOC'].includes(String(instance?.Modality ?? '').toUpperCase());
}
