import dcmjs from 'dcmjs';

/**
 * De-identification for exports, following the DICOM PS3.15 Annex E Basic
 * Application Level Confidentiality Profile with the Retain Patient
 * Characteristics option (sex, age, size and weight stay, as they matter for
 * reading). Dates can be kept (Retain Longitudinal Temporal Information, full
 * dates). Works on dcmjs's denaturalized dictionaries (tag → { vr, Value }).
 *
 * Series and study descriptions are kept; they rarely hold identifiers but
 * can, so the export dialog says so. Burned-in text in the pixels is not
 * removed: the dialog warns when a series may have it.
 */
type Dict = Record<string, { vr: string; Value?: any[] }>;

/** Removed (X). */
const REMOVE = new Set([
  '00100032', // Patient's Birth Time
  '00101000', // Other Patient IDs
  '00101001', // Other Patient Names
  '00101002', // Other Patient IDs Sequence
  '00101005', // Patient's Birth Name
  '00101040', // Patient's Address
  '00101060', // Patient's Mother's Birth Name
  '00101080', // Military Rank
  '00101081', // Branch of Service
  '00101090', // Medical Record Locator
  '00102150', // Country of Residence
  '00102152', // Region of Residence
  '00102154', // Patient's Telephone Numbers
  '00102160', // Ethnic Group
  '00102180', // Occupation
  '001021B0', // Additional Patient History
  '001021F0', // Patient's Religious Preference
  '00104000', // Patient Comments
  '00080080', // Institution Name
  '00080081', // Institution Address
  '00080082', // Institution Code Sequence
  '00081040', // Institutional Department Name
  '00080092', // Referring Physician's Address
  '00080094', // Referring Physician's Telephone Numbers
  '00080096', // Referring Physician Identification Sequence
  '00081048', // Physician(s) of Record
  '00081049', // Physician(s) of Record Identification Sequence
  '00081050', // Performing Physician's Name
  '00081052', // Performing Physician Identification Sequence
  '00081060', // Name of Physician(s) Reading Study
  '00081062', // Physician(s) Reading Study Identification Sequence
  '00081070', // Operators' Name
  '00081072', // Operator Identification Sequence
  '00081010', // Station Name
  '00181000', // Device Serial Number
  '00181030', // Protocol Name
  '00321032', // Requesting Physician
  '00321033', // Requesting Service
  '00324000', // Study Comments
  '00380010', // Admission ID
  '00380300', // Current Patient Location
  '00380400', // Patient's Institution Residence
  '00380500', // Patient State
  '00401001', // Requested Procedure ID
  '00400253', // Performed Procedure Step ID
  '00400275', // Request Attributes Sequence
  '00401400', // Requested Procedure Comments
  '00402400', // Imaging Service Request Comments
  '00204000', // Image Comments
  '00400555', // Acquisition Context Sequence
  '00080201', // Timezone Offset From UTC
  '00102000', // Medical Alerts
  '00102110', // Allergies
  '001021C0', // Pregnancy Status
]);

/** Emptied (Z): present but zero-length. */
const EMPTY = new Set([
  '00080050', // Accession Number
  '00200010', // Study ID
  '00080090', // Referring Physician's Name
  '00100030', // Patient's Birth Date
]);

/** Dates and times, emptied unless dates are kept. */
const DATES = new Set([
  '00080020', '00080021', '00080022', '00080023', '00080012', // Study, Series, Acquisition, Content, Instance Creation Date
  '00080030', '00080031', '00080032', '00080033', '00080013', // the matching times
  '0008002A', // Acquisition DateTime
  '00400244', '00400245', // Performed Procedure Step Start Date/Time
]);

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

function walk(dict: Dict, opts: DeidentifyOptions) {
  for (const tag of Object.keys(dict)) {
    const el = dict[tag];
    const group = parseInt(tag.slice(0, 4), 16);
    if (group % 2 === 1 || REMOVE.has(tag)) {
      delete dict[tag]; // private tags and listed identifiers
      continue;
    }
    if (EMPTY.has(tag) || (!opts.keepDates && DATES.has(tag))) {
      el.Value = [];
      continue;
    }
    if (el.vr === 'UI' && el.Value) {
      el.Value = el.Value.map((v: string) => mapUid(String(v), opts.uidMap));
      continue;
    }
    if (el.vr === 'SQ' && el.Value) {
      el.Value.forEach((item: Dict) => walk(item, opts));
    }
  }
}

export function deidentifyDict(dict: Dict, meta: Dict, opts: DeidentifyOptions) {
  walk(dict, opts);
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
