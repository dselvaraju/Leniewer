/**
 * The prior a reader compares against first: the most recent study of the
 * same patient that shares an imaging modality with the current one (a chest
 * X-ray is compared with the last chest X-ray, not with last week's MR).
 * Falls back to the most recent prior when none shares a modality.
 */
const NON_IMAGE = new Set(['KO', 'SR', 'PR', 'DOC', 'OT', 'REG', 'SEG', 'RTSTRUCT']);

export function imageModalities(modalities?: string): Set<string> {
  return new Set(
    String(modalities ?? '')
      .toUpperCase()
      .split(/[\\/,\s]+/)
      .filter(m => m && !NON_IMAGE.has(m))
  );
}

export function pickRelevantPrior<T extends { modalities?: string; date?: string; time?: string }>(
  current: T | null,
  priors: T[],
  isSamePatient: (p: T) => boolean
): T | undefined {
  if (!current) return undefined;
  const mods = imageModalities(current.modalities);
  const newestFirst = priors
    .filter(isSamePatient)
    .sort((a, b) => `${b.date ?? ''}${b.time ?? ''}`.localeCompare(`${a.date ?? ''}${a.time ?? ''}`));
  return newestFirst.find(p => [...imageModalities(p.modalities)].some(m => mods.has(m))) ?? newestFirst[0];
}
