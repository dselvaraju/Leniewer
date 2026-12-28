import { cache } from '@cornerstonejs/core';

export type Held = 'shown' | 'planes' | 'left' | 'late';

const STEP_MS = 50;
/** Settled: the image stood for this long after everything asked for had come. */
const QUIET_STEPS = 6;
const LIMIT_MS = 60_000;

/** The newest request of each pane, and the images its series was asked to open with. */
const requests = new Map<string, { displaySetInstanceUID: string; asked: Set<string> }>();

/**
 * Brings a pane to an image and keeps it there until its series has opened. The
 * engine goes back to the image a series opened with when that one arrives,
 * even if another was asked for since. The newest request wins, and the reader's
 * own next move ends it.
 */
export async function holdImage({ servicesManager, viewportId, displaySetInstanceUID, imageId }): Promise<Held> {
  const { viewportGridService, cornerstoneViewportService } = servicesManager.services;
  const before = requests.get(viewportId);
  const asked = new Set(before?.displaySetInstanceUID === displaySetInstanceUID ? before.asked : []).add(imageId);
  const request = { displaySetInstanceUID, asked };
  requests.set(viewportId, request);

  let standing = false;
  let moved = false;
  const move = () => void (moved = true);
  const moves = ['wheel', 'pointerdown', 'keydown'];
  moves.forEach(type => window.addEventListener(type, move, { capture: true, passive: true }));
  try {
    let quiet = 0;
    let planes = 0;
    for (let waited = 0; waited < LIMIT_MS; waited += STEP_MS) {
      if (requests.get(viewportId) !== request) return 'left';
      const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
      const opened = viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0] === displaySetInstanceUID;
      const index = opened ? viewport?.getImageIds?.().indexOf(imageId) ?? -1 : -1;
      // The pane may still hold the volume it showed before.
      planes = opened && typeof viewport?.setBlendMode === 'function' ? planes + 1 : 0;
      if (planes > QUIET_STEPS) return 'planes';
      if (index >= 0) {
        const current = viewport.getCurrentImageId?.();
        standing = current === imageId;
        if (!standing) {
          if (moved) return 'left';
          // Opened or asked for before this one, and perhaps still on its way.
          if (current) asked.add(current);
          viewport.setImageIdIndex(index);
          quiet = 0;
        } else if ([...asked].every(id => cache.isLoaded(id)) && ++quiet >= QUIET_STEPS) {
          return 'shown';
        }
      }
      // Moves the reader made while the series was not there yet had nothing to act on.
      if (index < 0) moved = false;
      await new Promise(resolve => setTimeout(resolve, STEP_MS));
    }
    return standing ? 'shown' : 'late';
  } finally {
    moves.forEach(type => window.removeEventListener(type, move, { capture: true }));
  }
}
