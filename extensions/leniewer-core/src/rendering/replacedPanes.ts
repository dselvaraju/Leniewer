import { BaseVolumeViewport, Enums, getEnabledElement, StackViewport, VolumeViewport } from '@cornerstonejs/core';

let installed = false;

/** Never settles: whoever waits goes no further. */
const never = () => new Promise<never>(() => undefined);

/** Waits as before, but a viewport replaced in the meantime never answers, nor fails. */
function endWhenReplaced(proto: any, name: string) {
  const original = proto[name];
  proto[name] = async function (this: any, ...args: unknown[]) {
    if (this.isDisabled) return never();
    try {
      const result = await original.apply(this, args);
      return this.isDisabled ? never() : result;
    } catch (error) {
      if (this.isDisabled) return never();
      throw error;
    }
  };
}

/** Leaves a step out for a replaced viewport. */
function skipWhenReplaced(proto: any, name: string) {
  const original = proto[name];
  proto[name] = function (this: any, ...args: unknown[]) {
    return this.isDisabled ? undefined : original.apply(this, args);
  };
}

/**
 * Opening a series, or planes, replaces the pane's viewport, but the new one
 * draws in the same place. A series that arrived late was drawn over the new
 * one, and its window, zoom and place were set on it. A replaced viewport
 * therefore draws nothing more, and what waits for it goes no further.
 */
export function installReplacedPanes(): void {
  if (installed) return;
  installed = true;

  const stack = StackViewport.prototype;
  endWhenReplaced(stack, 'setStack');
  skipWhenReplaced(stack, 'successCallback');

  const volume = BaseVolumeViewport.prototype;
  for (const proto of [volume, VolumeViewport.prototype]) {
    endWhenReplaced(proto, 'setVolumes');
    endWhenReplaced(proto, 'addVolumes');
  }
  // The steps in them that reach the picture.
  skipWhenReplaced(volume, '_setVolumeActors');
  skipWhenReplaced(volume, 'addActors');
  skipWhenReplaced(volume, 'initializeColorTransferFunction');

  for (const proto of [stack, volume]) {
    for (const name of ['setProperties', 'setCamera', 'setDisplayArea']) skipWhenReplaced(proto, name);
  }

  // A volume made ready for a replaced viewport tells its window by the name of the pane.
  window.addEventListener(
    Enums.Events.VOI_MODIFIED,
    event => {
      const { volumeId } = (event as CustomEvent).detail ?? {};
      if (!volumeId || !(event.target instanceof HTMLDivElement)) return;
      const viewport = getEnabledElement(event.target)?.viewport as any;
      if (viewport && !viewport.getAllVolumeIds?.().includes(volumeId)) event.stopImmediatePropagation();
    },
    true
  );
}

const guarded = new WeakSet<object>();
/** As long as the engine itself waits for a segmentation. */
const OVERLAY_MS = 120_000;

/** Whether this is what the pane was last given: its series, and those its overlays are drawn on. */
export function isForPane(services: any, viewportId: string, viewportData: any): boolean {
  const { viewportGridService, displaySetService } = services;
  if (!viewportGridService.getState().viewports.has(viewportId)) return true;
  const given: string[] = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
  const data = [viewportData?.data].flat().map((d: any) => d?.displaySetInstanceUID).filter(Boolean);
  if (!given.length || !data.length) return true;
  const allowed = new Set(given.flatMap(uid => [uid, displaySetService.getDisplaySetByUID(uid)?.referencedDisplaySetInstanceUID]));
  return given.every(uid => data.includes(uid)) && data.every(uid => allowed.has(uid));
}

/**
 * A series can take long to be made ready, a segmentation above all. When the
 * reader opened another one in the pane meanwhile, the late one is not opened.
 */
export function guardPaneData(services: any): void {
  const service = services.cornerstoneViewportService;
  if (guarded.has(service)) return;
  guarded.add(service);

  for (const name of ['setViewportData', 'updateViewport']) {
    const original = service[name].bind(service);
    service[name] = (viewportId: string, viewportData: any, ...rest: unknown[]) =>
      isForPane(services, viewportId, viewportData) ? original(viewportId, viewportData, ...rest) : undefined;
  }

  const addOverlay = service.addOverlayRepresentationForDisplaySet.bind(service);
  service.addOverlayRepresentationForDisplaySet = async (displaySet: any, viewport: any) => {
    if (displaySet.loadingPromise) {
      // A failed load is told by the engine's own wait below.
      const loaded = Promise.resolve(displaySet.loadingPromise).catch(() => undefined);
      await Promise.race([loaded, new Promise(resolve => setTimeout(resolve, OVERLAY_MS))]);
    }
    if (viewport.isDisabled) return never();
    const result = await addOverlay(displaySet, viewport);
    return viewport.isDisabled ? never() : result;
  };
}
