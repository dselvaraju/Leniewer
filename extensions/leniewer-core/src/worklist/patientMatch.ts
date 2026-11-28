/**
 * Same-patient check shared by the worklist and the series tray. A study is
 * only trusted as the same patient when MRN, name and birth date all match;
 * an MRN on its own is not enough (merged or reused MRNs, typos at the scanner).
 */
export const normalizeName = (n: unknown) => {
  const s = typeof n === 'string' ? n : (n as any)?.Alphabetic ?? (n as any)?.[0]?.Alphabetic ?? '';
  return String(s).normalize('NFKC').toUpperCase().replace(/[^\p{L}]/gu, '');
};

export type PatientIdentity = { mrn?: string; name?: unknown; birthDate?: string };

export function isSamePatient(a: PatientIdentity, b: PatientIdentity) {
  return (
    !!a.mrn &&
    a.mrn === b.mrn &&
    normalizeName(a.name) !== '' &&
    normalizeName(a.name) === normalizeName(b.name) &&
    (a.birthDate || '') === (b.birthDate || '')
  );
}
