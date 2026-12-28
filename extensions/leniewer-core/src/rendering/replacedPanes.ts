import { BaseVolumeViewport, Enums, getEnabledElement, StackViewport } from '@cornerstonejs/core';

let installed = false;

/** Never settles: whoever waits goes no further. */
const never = () => new Promise<never>(() => undefined);

/** Waits as before, but a viewport replaced in the meantime never answers, nor fails. */
function endWhenReplaced(proto: any, name: string) {
  const original = proto[name];
  proto[name] = async function (this: any, ...args: unknown[]) {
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
  endWhenReplaced(volume, 'setVolumes');
  endWhenReplaced(volume, 'addVolumes');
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
