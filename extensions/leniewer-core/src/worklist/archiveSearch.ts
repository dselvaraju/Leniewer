import { DicomMetadataStore } from '@ohif/core';
import { withoutKeyObjectModality } from '../keyImages/hideKeyObjects';
import { displayName, fromInstance, Study } from './patientMatch';

/** A study as the archive lists it. `study` is what the patient rule reads. */
export type WorklistStudy = {
  studyInstanceUid: string;
  date: string;
  time: string;
  accession: string;
  mrn: string;
  patientName: string;
  patientBirthDate: string;
  instances: number;
  description: string;
  modalities: string;
  referringPhysicianName: string;
  study: Study;
};

/** The engine's search asks for less, and drops the issuer, the sex and every name group but one. */
const FIELDS = [
  '00080020', // Study Date
  '00080030', // Study Time
  '00080060', // Modality
  '00080061', // Modalities in Study
  '00080090', // Referring Physician's Name
  '00081030', // Study Description
  '00100010', // Patient's Name
  '00100020', // Patient ID
  '00100021', // Issuer of Patient ID
  '00100030', // Patient's Birth Date
  '00100040', // Patient's Sex
  '00201208', // Number of Study Related Instances
].join(',');

const values = (row: any, tag: string): any[] => (row?.[tag]?.Value ?? []).filter((v: unknown) => v !== null && v !== undefined);
const first = (row: any, tag: string): string => String(values(row, tag)[0] ?? '');

function fromArchive(row: any): WorklistStudy {
  const name = values(row, '00100010')[0];
  const modalities = withoutKeyObjectModality((values(row, '00080061').length ? values(row, '00080061') : values(row, '00080060')).join('\\'));
  const [date, time, mrn, birthDate] = ['00080020', '00080030', '00100020', '00100030'].map(t => first(row, t));
  return {
    studyInstanceUid: first(row, '0020000D'),
    date,
    time,
    accession: first(row, '00080050'),
    mrn,
    patientName: displayName(name),
    patientBirthDate: birthDate,
    instances: Number(first(row, '00201208')) || 0,
    description: first(row, '00081030'),
    modalities,
    referringPhysicianName: displayName(values(row, '00080090')[0]),
    study: { mrn, issuer: first(row, '00100021'), name, birthDate, sex: first(row, '00100040'), date, time, modalities },
  };
}

/** Local files: there is no archive, only what is open. */
function fromOpenFiles(row: any): WorklistStudy {
  const series: any[] = DicomMetadataStore.getStudy(row.studyInstanceUid)?.series ?? [];
  const study = { ...fromInstance(series.find(s => s?.instances?.[0])?.instances[0]), modalities: row.modalities };
  return { ...row, patientName: displayName(study.name), patientBirthDate: study.birthDate ?? '', mrn: study.mrn ?? '', study };
}

const query = (dataSource: any, params: any) => {
  const { supportsFuzzyMatching, supportsWildcard } = dataSource.getConfig?.() ?? {};
  return dataSource.query.studies.mapParams?.(params, { supportsFuzzyMatching, supportsWildcard });
};

export async function searchStudies(dataSource: any, params: any): Promise<WorklistStudy[]> {
  const mapped = query(dataSource, params);
  if (!mapped) return ((await dataSource.query.studies.search(params)) ?? []).filter(Boolean).map(fromOpenFiles);
  // Without a study named, the engine's instance search asks for studies and hands back the plain answer.
  const rows = await dataSource.query.instances.search(undefined, { ...mapped, includefield: FIELDS });
  // An answer cut short, or a sign-in page in its place, is not an empty list.
  if (!Array.isArray(rows)) throw new Error('the archive did not send a list');
  return rows.map(fromArchive);
}

const MOST = 500;

/** Other studies filed under the same ID. Throws when the archive cannot be asked. */
export async function searchSameId(dataSource: any, uid: string, id: unknown): Promise<WorklistStudy[]> {
  const mrn = String(id ?? '').trim();
  if (!mrn) throw new Error('no patient ID to search for');
  if (!query(dataSource, {})) throw new Error('no archive to search');
  const rows = await searchStudies(dataSource, { patientId: mrn, disableWildcard: true, limit: MOST });
  // Some archives answer with more than was asked for.
  return rows
    .filter(r => r.studyInstanceUid !== uid && r.mrn.trim().toUpperCase() === mrn.toUpperCase())
    .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
}
