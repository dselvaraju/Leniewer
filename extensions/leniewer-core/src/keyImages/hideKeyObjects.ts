import { KOS_SOP_CLASS_UID } from './kos';

const isKeyObject = (i: any) => i?.SOPClassUID === KOS_SOP_CLASS_UID || i?.Modality === 'KO';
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
