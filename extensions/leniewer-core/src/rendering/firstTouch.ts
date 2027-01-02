import { getEnabledElement, getRenderingEngines, utilities as csUtils } from '@cornerstonejs/core';
import { annotation, ToolGroupManager } from '@cornerstonejs/tools';

const history: any = csUtils.HistoryMemo.DefaultHistoryMemo;
const STEPS = ['position', 'undoAvailable', 'redoAvailable', 'isRecordingGrouped'] as const;

const uids = () => annotation.state.getAllAnnotations().map(a => a.annotationUID!);
const viewports = (): any[] => (getRenderingEngines() ?? []).flatMap(e => e.getViewports());
const viewOf = (v: any) => {
  try {
    return { camera: v.getCamera?.(), voiRange: v.getProperties?.().voiRange, image: v.getCurrentImageIdIndex?.() };
  } catch {
    return {}; // no picture yet
  }
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Ends what the tools have in hand, without the engine taking a beginning for a finished measurement. */
function stopTools(element: HTMLDivElement) {
  const { viewportId, renderingEngineId } = getEnabledElement(element) ?? {};
  const group: any = viewportId && ToolGroupManager.getToolGroupForViewport(viewportId, renderingEngineId);
  const evt = { detail: { element } };
  for (const tool of Object.values<any>(group?._toolInstances ?? {})) {
    if (tool.editData?.annotation) {
      tool.editData.newAnnotation = false;
      if (tool.isDrawing) tool.cancel(element);
      if (tool.editData) tool._endCallback?.(evt);
    } else if (tool.drawData) {
      tool.drawData.canvasPoints.splice(1); // too short to be kept
      tool.cancel(element);
    }
    tool.memo = null;
  }
  if (element.querySelector('.magnifyTool')) group._toolInstances.Magnify?._dragEndCallback(evt);
}

/**
 * The tool in use begins at first touch, before it is known that the finger
 * stays for a long press. Keeps how things were then; the function it gives
 * back takes away all that was begun since: a drawing, a move of one, a change
 * of window or view, and their undo steps.
 */
export function rememberFirstTouch(): (element: HTMLDivElement) => void {
  const steps = { ...Object.fromEntries(STEPS.map(k => [k, history[k]])), ring: [...history.ring] } as any;
  const drawn = new Set(uids());
  const views = viewports().map(v => [v, viewOf(v)] as const);

  return element => {
    stopTools(element);
    history.isRecordingGrouped = false;
    history.undo((history.position - steps.position + history.size) % history.size);
    for (const uid of uids().filter(id => !drawn.has(id))) {
      annotation.selection.setAnnotationSelected(uid, false);
      annotation.state.removeAnnotation(uid);
    }
    Object.assign(history, steps);
    for (const [v, was] of views) {
      const now = viewOf(v);
      if (was.image !== now.image && v.setImageIdIndex) void v.setImageIdIndex(was.image);
      if (was.voiRange && !same(was.voiRange, now.voiRange)) v.setProperties({ voiRange: was.voiRange });
      if (was.camera && !same(was.camera, now.camera)) v.setCamera(was.camera);
    }
    viewports().forEach(v => v.render());
  };
}

/** Undo and redo reach back over one study only. */
export const forgetSteps = () => void (history.size = history.size);
export const canUndo = (): boolean => history.canUndo;
export const canRedo = (): boolean => history.canRedo;
