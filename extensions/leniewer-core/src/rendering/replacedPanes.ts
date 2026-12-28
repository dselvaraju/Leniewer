import { StackViewport } from '@cornerstonejs/core';

let installed = false;

/**
 * Opening a series replaces the pane's viewport, but the new one draws in the
 * same place. An image of the series before, arriving late, was drawn over the
 * new one, and that series' window and zoom were set on it. A replaced viewport
 * therefore does nothing more.
 */
export function installReplacedPanes(): void {
  if (installed) return;
  installed = true;
  const proto = StackViewport.prototype as any;

  const { successCallback, setStack } = proto;
  proto.successCallback = function (this: any, ...args: unknown[]) {
    if (!this.isDisabled) successCallback.apply(this, args);
  };
  proto.setStack = async function (this: any, ...args: unknown[]) {
    const imageId = await setStack.apply(this, args);
    // Whoever waits would go on to set the window, zoom and place: never told.
    return this.isDisabled ? new Promise(() => undefined) : imageId;
  };
}
