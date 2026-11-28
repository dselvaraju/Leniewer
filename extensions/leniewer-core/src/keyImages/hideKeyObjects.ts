import { KOS_SOP_CLASS_UID } from './kos';
import { isLeniewerReport } from '../report/reportSr';

// Leniewer's own report SRs are read by the Report panel, not shown as a series either.
const isKeyObject = (i: any) => i?.SOPClassUID === KOS_SOP_CLASS_UID || i?.Modality === 'KO' || isLeniewerReport(i);
const WRAPPED = Symbol('leniewer.hideKeyObjects');

/**
 * Key Object Selection documents are notes about images, not images. Keep
 * them out of display sets, so they never get a series card, a viewport or a
 * place in a hanging protocol (the engine would otherwise try to load a frame
 * from them). The Key images panel reads them from the metadata store instead.
 */
export function hideKeyObjectsFromDisplaySets(displaySetService: any) {
  const original = displaySetService.makeDisplaySets;
  if (!original || original[WRAPPED]) return;
  const wrapped = (input: any[], options: any = {}) => {
    if (!input?.length) return original(input, options);
    if (options?.batch) {
      const kept = input.map(set => set.filter(i => !isKeyObject(i))).filter(set => set.length);
      return kept.length ? original(kept, options) : [];
    }
    const kept = input.filter(i => !isKeyObject(i));
    return kept.length ? original(kept, options) : [];
  };
  wrapped[WRAPPED] = true;
  displaySetService.makeDisplaySets = wrapped;
}

/** "CT\\KO" → "CT": key-image notes are not a modality the reader looks for. */
export function withoutKeyObjectModality(modalities?: string): string {
  const kept = (modalities ?? '')
    .split(/[\\/,]/)
    .filter(m => m && m !== 'KO')
    .join('\\');
  return kept || modalities || '';
}

/** Study search results (study browser header, priors) list modalities without KO. */
export function hideKeyObjectsFromStudySearch(dataSource: any) {
  const studies = dataSource?.query?.studies;
  const original = studies?.search;
  if (!original || original[WRAPPED]) return;
  const wrapped = async (...args: any[]) => {
    const results = await original.apply(studies, args);
    return Array.isArray(results)
      ? results.map(r => (r?.modalities ? { ...r, modalities: withoutKeyObjectModality(r.modalities) } : r))
      : results;
  };
  wrapped[WRAPPED] = true;
  studies.search = wrapped;
}
