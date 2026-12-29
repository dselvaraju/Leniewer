import { getRenderingEngines } from '@cornerstonejs/core';
import { utilities } from '@cornerstonejs/tools';

let installed = false;

/**
 * The same image in two panes: after a quick drag, the pane that was not drawn
 * in kept the length of a moment before beside the final line. Once the pointer
 * is up and the value is worked out, every pane draws its measurements again.
 */
export function installSettledValues() {
  if (installed) return;
  installed = true;
  const redraw = () => {
    const ids = (getRenderingEngines() ?? []).flatMap(e => e.getViewports().map(v => v.id));
    if (ids.length > 1) utilities.triggerAnnotationRenderForViewportIds(ids);
  };
  document.addEventListener('pointerup', () => [150, 700].forEach(ms => window.setTimeout(redraw, ms)), true);
}
