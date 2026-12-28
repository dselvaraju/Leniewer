import { metaData } from '@cornerstonejs/core';
import { slicesOf, stackedFrames, unevenSlices } from './evenSlices';

const manyFrames = (instance: any) => Number(instance?.NumberOfFrames) > 1;

/** Images of many frames whose place in the body the engine gets wrong: it reads one position for all of them. */
const unplaced = new Set<string>();
let asking = false;

/** Such an image shares no space with other series, so no reference line or linked scrolling points to a false place. */
function placeProvider(type: string, imageId: string) {
  if (type !== 'imagePlaneModule' || asking || !unplaced.size) return undefined;
  if (!unplaced.has(metaData.get('instance', imageId)?.SOPInstanceUID)) return undefined;
  asking = true;
  try {
    const plane = metaData.get(type, imageId);
    return plane && { ...plane, frameOfReferenceUID: `${plane.frameOfReferenceUID}.unplaced` };
  } finally {
    asking = false;
  }
}

/** Marks each series that makes no true volume as it arrives, before anything is arranged on screen. */
export function markSeries(displaySetService: any) {
  metaData.addProvider(placeProvider, 20_000);
  const mark = (sets: any[] = []) =>
    sets.forEach(ds => {
      if (!ds || ds.isOverlayDisplaySet) return;
      const instances: any[] = ds.instances ?? ds.images ?? [];
      const loose = instances.filter(i => manyFrames(i) && !stackedFrames(i));
      if (loose.length) ds.isReconstructable = false;
      loose.filter(i => i.Modality === 'NM' || i.ImagePositionPatient).forEach(i => unplaced.add(i.SOPInstanceUID));
      // Also where the engine refused by itself, so that every way to a volume knows, and says why.
      if (unevenSlices(slicesOf(instances))) {
        ds.isReconstructable = false;
        ds.unevenSlices = true;
      }
    });
  mark(displaySetService.getActiveDisplaySets());
  const { unsubscribe } = displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, (evt: any) => mark(evt?.displaySetsAdded));
  return () => {
    metaData.removeProvider(placeProvider);
    unsubscribe();
  };
}
