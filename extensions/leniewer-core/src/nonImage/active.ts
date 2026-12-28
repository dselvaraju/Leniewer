import { useEffect, useState } from 'react';
import { commandApplies } from './data/allowedCommands';

/** Ribbon buttons that still make sense on an ECG, PDF, video or message. */
const STILL_APPLY = new Set(['Layout', 'leniewer.export', 'TagBrowser']);
/** Undo and redo change annotations in other viewports. */
export const EDITS = new Set(['undo', 'redo']);
export const NOT_FOR_THIS_ITEM = 'Works on images only';

export function isNonImageViewport(servicesManager: any, viewportId?: string): boolean {
  const { viewportGridService, displaySetService } = servicesManager.services;
  const id = viewportId ?? viewportGridService.getActiveViewportId();
  const uids: string[] = (id && viewportGridService.getState().viewports?.get(id)?.displaySetInstanceUIDs) || [];
  return uids.some(uid => !!displaySetService.getDisplaySetByUID(uid)?.leniewerItem);
}

export const toolApplies = (toolId: string, nonImage: boolean) => !nonImage || STILL_APPLY.has(toolId);

/** Whether the active viewport shows something that is not an image; follows the grid. */
export function useNonImageActive(servicesManager: any): boolean {
  const { viewportGridService } = servicesManager.services;
  const [nonImage, setNonImage] = useState(() => isNonImageViewport(servicesManager));
  useEffect(() => {
    const update = () => setNonImage(isNonImageViewport(servicesManager));
    update();
    const E = viewportGridService.EVENTS;
    const subs = [E.GRID_STATE_CHANGED, E.ACTIVE_VIEWPORT_ID_CHANGED, E.LAYOUT_CHANGED].map(ev =>
      viewportGridService.subscribe(ev, update)
    );
    return () => subs.forEach(s => s.unsubscribe());
  }, [servicesManager, viewportGridService]);
  return nonImage;
}

const guarded = new WeakSet<object>();

/**
 * Every way to run a command (shortcut, button, menu, palette) ends in the
 * manager's runCommand, so the rule is applied there and nowhere else.
 */
export function guardCommands({ servicesManager, commandsManager }: any) {
  if (guarded.has(commandsManager)) return;
  guarded.add(commandsManager);
  const original = commandsManager.runCommand;
  let inside = 0; // an allowed command may use others to do its work
  commandsManager.runCommand = function (name: unknown, ...rest: unknown[]) {
    // A function is a wrapper whose own commands come through here by name.
    if (typeof name !== 'string') return original.call(this, name, ...rest);
    if (!inside && !commandApplies(name, isNonImageViewport(servicesManager))) return undefined;
    inside++;
    try {
      return original.call(this, name, ...rest);
    } finally {
      inside--;
    }
  };
}
