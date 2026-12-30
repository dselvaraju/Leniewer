export type Shown = 'done' | 'planes' | 'late';

const STEP_MS = 50;
/** The pane has this long to be given the series, and this long to open it. */
const GIVEN_MS = 3_000;
const OPEN_MS = 60_000;
/** A pane may still have the planes it showed before for this many looks. */
const PLANES_STEPS = 6;

/** The newest request of each pane. */
const requests = new Map<string, object>();

/**
 * Moves a pane to an image, once, as soon as the pane has the image's series.
 * After that the pane is the reader's. The newest request for a pane wins, and
 * a pane given another series is left alone.
 */
export async function showImage({ servicesManager, viewportId, displaySetInstanceUID, imageId }): Promise<Shown> {
  const { viewportGridService, cornerstoneViewportService } = servicesManager.services;
  const request = {};
  requests.set(viewportId, request);
  let given = false;
  let planes = 0;
  try {
    for (let waited = 0; waited < (given ? OPEN_MS : GIVEN_MS); waited += STEP_MS) {
      if (requests.get(viewportId) !== request) return 'done';
      if (viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0] === displaySetInstanceUID) {
        given = true;
        const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
        if (typeof viewport?.setBlendMode === 'function') {
          if (++planes > PLANES_STEPS) return 'planes';
        } else {
          const index = (viewport?.getImageIds?.() ?? []).indexOf(imageId);
          if (index >= 0) {
            // The pane itself says so when the image can't be loaded.
            Promise.resolve(viewport.setImageIdIndex(index)).catch(() => undefined);
            return 'done';
          }
        }
      } else if (given) {
        return 'done';
      }
      await new Promise(resolve => setTimeout(resolve, STEP_MS));
    }
    return 'late';
  } finally {
    if (requests.get(viewportId) === request) requests.delete(viewportId);
  }
}
