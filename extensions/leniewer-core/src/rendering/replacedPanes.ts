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

/** The series a pane is given, in one word; empty when it is not on screen. */
const givenTo = (services: any, viewportId?: string): string =>
  (viewportId && services.viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.join()) || '';

/**
 * A series can take long to be made ready, a segmentation above all. When the
 * reader opened another one in the pane meanwhile, the late one is not opened.
 * What the pane was given when the series was asked for is compared with what it
 * is given now, and not with the series itself: a report opens the images it
 * was measured on.
 */
export function guardPaneData(services: any): void {
  const { cornerstoneViewportService: service, cornerstoneCacheService: maker } = services;
  if (guarded.has(service)) return;
  guarded.add(service);

  /** What the pane was given when this was asked for. */
  const askedWith = new WeakMap<object, string>();

  const create = maker.createViewportData.bind(maker);
  maker.createViewportData = async (displaySets: any, viewportOptions: any, ...rest: unknown[]) => {
    const made = create(displaySets, viewportOptions, ...rest);
    made.catch(() => undefined); // told to the asker below
    // The pane asks a moment before the grid can say what it was given.
    await Promise.resolve();
    const given = givenTo(services, viewportOptions?.viewportId);
    const data = await made;
    if (data && given) askedWith.set(data, given);
    return data;
  };
  const renew = maker.invalidateViewportData.bind(maker);
  maker.invalidateViewportData = async (old: any, ...rest: unknown[]) => {
    const data = await renew(old, ...rest);
    const given = old && askedWith.get(old);
    if (data && given) askedWith.set(data, given);
    return data;
  };

  for (const name of ['setViewportData', 'updateViewport']) {
    const original = service[name].bind(service);
    service[name] = (viewportId: string, viewportData: any, ...rest: unknown[]) => {
      const given = viewportData && askedWith.get(viewportData);
      return given && given !== givenTo(services, viewportId) ? undefined : original(viewportId, viewportData, ...rest);
    };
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
