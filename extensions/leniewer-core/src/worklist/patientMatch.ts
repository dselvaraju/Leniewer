/**
 * Same-patient check shared by the worklist, the series tray and every
 * Current/Prior label. A study is only trusted as the same patient when MRN,
 * name and birth date all match; an MRN on its own is not enough (merged or
 * reused MRNs, typos at the scanner). Two hospitals can give out the same MRN,
 * so where both studies name the issuer, that must match too.
 */
export const normalizeName = (n: unknown) => {
  const s = typeof n === 'string' ? n : (n as any)?.Alphabetic ?? (n as any)?.[0]?.Alphabetic ?? '';
  return String(s).normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
};

export type PatientIdentity = { mrn?: string; issuer?: string; name?: unknown; birthDate?: string };

export function isSamePatient(a: PatientIdentity, b: PatientIdentity) {
  return (
    !!a.mrn &&
    a.mrn === b.mrn &&
    (!a.issuer || !b.issuer || a.issuer === b.issuer) &&
    normalizeName(a.name) !== '' &&
    normalizeName(a.name) === normalizeName(b.name) &&
    (a.birthDate || '') === (b.birthDate || '')
  );
}

/** The patient named in an instance's metadata. */
export const patientOf = (instance: any): PatientIdentity => ({
  mrn: instance?.PatientID,
  issuer: instance?.IssuerOfPatientID,
  name: instance?.PatientName,
  birthDate: instance?.PatientBirthDate,
});

/**
 * What a study is to the one being read. `different`: not confirmed to be the
 * same patient, so never a prior. `unknown`: the study being read is not open,
 * so there is nothing to compare with.
 */
export type StudyRelation = 'current' | 'prior' | 'different' | 'unknown';

export function studyRelation(currentUid: string | undefined, current: any, instance: any): StudyRelation {
  if (!currentUid || instance?.StudyInstanceUID === currentUid) return 'current';
  if (!current) return 'unknown';
  return isSamePatient(patientOf(current), patientOf(instance)) ? 'prior' : 'different';
}

export const RELATION_LABEL: Record<StudyRelation, string> = {
  current: 'Current',
  prior: 'Prior',
  different: 'Different patient',
  unknown: 'Not the current study',
};

const instanceOf = (study: any) => study?.series?.[0]?.instances?.[0] ?? study;

/**
 * For hanging protocols: 0 for the study being read, 1 for the first prior in
 * the order asked for, and so on; -1 for another patient's study, which is
 * never hung as a prior.
 */
export function studyOrder(study: any, studies: any[] = []): number {
  const list = studies.filter(Boolean);
  const current = instanceOf(list[0]);
  const same = list.filter((s, i) => i === 0 || isSamePatient(patientOf(current), patientOf(instanceOf(s))));
  return same.findIndex(s => s.StudyInstanceUID === study?.StudyInstanceUID);
}
