import React from 'react';
import { Corner, CornerText } from './CornerText';

/**
 * Leniewer's corner text in place of the engine's: who and when top left, the
 * series top right, window and zoom bottom left, image number bottom right.
 * CornerText moves it for mammograms, X-rays and small panes.
 */
const corner = (at: Corner) => ({ $set: [{ id: `lnw-corner-${at}`, title: 'Corner text', contentF: (p: any) => <CornerText {...p} at={at} /> }] });

export const leniewerOverlayCustomizations = {
  'viewportOverlay.topLeft': corner('tl'),
  'viewportOverlay.topRight': corner('tr'),
  'viewportOverlay.bottomLeft': corner('bl'),
  'viewportOverlay.bottomRight': corner('br'),
};
