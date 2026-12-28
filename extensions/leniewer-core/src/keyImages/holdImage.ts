import { cache } from '@cornerstonejs/core';
import { failed } from '../nonImage/imageState';

export type Held = 'done' | 'planes' | 'late';

const STEP_MS = 50;
/** The pane stood still for this long after every image asked for had come. */
const QUIET_STEPS = 6;
/** The pane has this long to take the series, and the images to come. */
const LIMIT_MS = 60_000;

type Request = { displaySetInstanceUID: string; asked: Set<string> };
/** The newest request of each pane, with the images its series was asked for while opening. */
const requests = new Map<string, Request>();

const arrived = (imageId: string) => cache.isLoaded(imageId) || failed.has(imageId);

/**
 * Brings a pane to an image and keeps its place while its series opens. When an
 * image asked for earlier arrives, the engine goes back to it, whatever was
 * chosen since. So the pane is kept at the newest place: the image asked for, or
 * the one the reader has moved on to. A newer request takes over from this one.
 */
export async function holdImage({ servicesManager, viewportId, displaySetInstanceUID, imageId }): Promise<Held> {
  const { viewportGridService, cornerstoneViewportService } = servicesManager.services;
  const before = requests.get(viewportId);
  const asked = new Set(before?.displaySetInstanceUID === displaySetInstanceUID ? before.asked : []).add(imageId);
  const request: Request = { displaySetInstanceUID, asked };
  requests.set(viewportId, request);

  let place = imageId;
  let seen = false;
  let planes = 0;
  let quiet = 0;
  for (let waited = 0; waited < LIMIT_MS; waited += STEP_MS) {
    if (requests.get(viewportId) !== request) return 'done';
    const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
    const holdsSeries = viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0] === displaySetInstanceUID;
    // Another series was opened here since, or the study was left.
    if (seen && (!holdsSeries || !viewport)) return 'done';
    const isVolume = typeof viewport?.setBlendMode === 'function';
    // The pane may still have the volume it showed before.
    planes = holdsSeries && isVolume ? planes + 1 : 0;
    if (planes > QUIET_STEPS) return 'planes';
    const ids: string[] = (holdsSeries && !isVolume && viewport?.getImageIds?.()) || [];
    if (ids.includes(imageId)) {
      const current: string | undefined = viewport.getCurrentImageId?.();
      // What the series opened with, which may still be on its way.
      if (!seen && current) asked.add(current);
      seen = true;
      if (current && current !== place && !asked.has(current)) {
        place = current; // the reader moved on, or cine plays
        quiet = 0;
      } else if (current !== place) {
        Promise.resolve(viewport.setImageIdIndex(ids.indexOf(place))).catch(() => undefined); // a pane that is just being replaced
        quiet = 0;
      } else if ([...asked].every(arrived) && ++quiet >= QUIET_STEPS) {
        requests.delete(viewportId);
        return 'done';
      }
    }
    await new Promise(resolve => setTimeout(resolve, STEP_MS));
  }
  if (requests.get(viewportId) === request) requests.delete(viewportId);
  return seen ? 'done' : 'late';
}
