import { NO_SUV, noSuvPreset } from '../toolbar/presets';
import { resetOverlayWindows } from '../overlays/petColours';
import { useEffect, useState } from 'react';
import { commandApplies } from './data/allowedCommands';
import { activeProtocolId, chooseVolumeSeries, isVolumeProtocol, nothingHung, volumeRefusal, volumeSeries } from '../toolbar/volumeTools';

/** Tools that still make sense on an ECG, PDF, video or message. Undo and redo change other viewports. */
const STILL_APPLY = new Set(['leniewer.export', 'TagBrowser', 'leniewer.cornerText']);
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
  if (!original) return; // named by the startup check
  const { displaySetService, hangingProtocolService, viewportGridService, cornerstoneViewportService, uiNotificationService } =
    servicesManager.services;
  let before = 'default'; // the arrangement a volume view was opened from
  let inside = 0; // an allowed command may use others to do its work
  commandsManager.runCommand = function (name: unknown, ...rest: unknown[]) {
    // A function is a wrapper whose own commands come through here by name.
    if (typeof name !== 'string') return original.call(this, name, ...rest);
    // The engine's own capture window knows nothing of images that did not load.
    if (name === 'showDownloadViewportModal') return this.runCommand('leniewerOpenExport');
    if (!inside && !commandApplies(name, isNonImageViewport(servicesManager))) return undefined;
    const options: any = rest[0] ?? {};
    if (name === 'setWindowLevelPreset') {
      // An empty pane has no image for a preset to act on.
      const viewport = cornerstoneViewportService.getCornerstoneViewport(options.viewportId ?? viewportGridService.getActiveViewportId());
      if (!viewport?.getImageData?.()) return undefined;
      const [uid] = viewportGridService.getDisplaySetsUIDsForViewport(options.viewportId ?? viewportGridService.getActiveViewportId()) ?? [];
      if (noSuvPreset(displaySetService.getDisplaySetByUID(uid))) {
        uiNotificationService?.show({ title: 'Window', message: NO_SUV, type: 'info', duration: 6000 });
        return undefined;
      }
    }
    if ((name === 'toggleHangingProtocol' || name === 'setHangingProtocol') && isVolumeProtocol(hangingProtocolService, options.protocolId)) {
      const current = activeProtocolId(hangingProtocolService);
      if (current !== options.protocolId) {
        const reason = volumeRefusal(servicesManager);
        if (reason) {
          uiNotificationService?.show({ title: 'Volume view', message: reason, type: 'info', duration: 6000 });
          return undefined;
        }
        if (current && !isVolumeProtocol(hangingProtocolService, current)) before = current;
        chooseVolumeSeries(volumeSeries(servicesManager).displaySetInstanceUID);
        // Matched afresh: the engine would reuse the series of the last volume view.
        if (name === 'setHangingProtocol') rest[0] = { ...options, reset: true };
      } else if (name === 'toggleHangingProtocol' && nothingHung(viewportGridService)) {
        // Nothing to go back from: arrange the study afresh.
        return this.runCommand('setHangingProtocol', { protocolId: before, reset: true });
      }
    }
    inside++;
    try {
      const result = original.call(this, name, ...rest);
      if (name === 'resetViewport') resetOverlayWindows(cornerstoneViewportService.getCornerstoneViewport(options.viewportId ?? viewportGridService.getActiveViewportId()));
      return result;
    } finally {
      inside--;
    }
  };
}
