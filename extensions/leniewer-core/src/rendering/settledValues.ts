import { eventTarget, getRenderingEngines } from '@cornerstonejs/core';
import { Enums, utilities } from '@cornerstonejs/tools';
import { toolOf } from '../findings/toolValues';

let installed = false;

/**
 * A drawing keeps values for every image and volume it was seen on. Moved in
 * planes, it kept the old value for an image that no pane shows any more. What
 * can't be worked out again now goes; the tool makes it anew when it is seen there.
 */
function dropOldValues(evt: any) {
  const { annotation, changeType } = evt.detail;
  const { HandlesUpdated, StatsUpdated } = Enums.ChangeTypes;
  if (![HandlesUpdated, StatsUpdated].includes(changeType)) return;
  const tool = toolOf(annotation.metadata.toolName);
  const values = annotation.data.cachedStats ?? {};
  const targets = Object.keys(values);
  const old = tool?.getTargetImageData ? targets.filter(id => !tool.getTargetImageData(id)) : [];
  if (old.length < targets.length) old.forEach(id => delete values[id]);
}

/**
 * The same image in two panes: after a quick drag, the pane that was not drawn
 * in kept the length of a moment before beside the final line. Once the pointer
 * is up and the value is worked out, every pane draws its measurements again.
 */
export function installSettledValues() {
  if (installed) return;
  installed = true;
  eventTarget.addEventListener(Enums.Events.ANNOTATION_MODIFIED, dropOldValues);
  const redraw = () => {
    const ids = (getRenderingEngines() ?? []).flatMap(e => e.getViewports().map(v => v.id));
    if (ids.length > 1) utilities.triggerAnnotationRenderForViewportIds(ids);
  };
  document.addEventListener('pointerup', () => [150, 700].forEach(ms => window.setTimeout(redraw, ms)), true);
}
