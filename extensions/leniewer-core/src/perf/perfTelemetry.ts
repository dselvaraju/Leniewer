import { cache, eventTarget, Enums, getEnabledElementByViewportId } from '@cornerstonejs/core';

/**
 * Lightweight performance telemetry for the Leniewer viewer.
 *
 * Records, per study open:
 *  - firstImageMs: mode enter -> first CORNERSTONE_IMAGE_RENDERED on any viewport
 *  - imagesLoaded: number of distinct images decoded into the cache since mode enter
 *  - lastImageLoadedMs: time of the most recent image load (approximates "fully loaded")
 *
 * Results are exposed on `window.__LENIEWER_PERF__` so Playwright perf tests and
 * the browser console can read them, and emitted as `performance.mark`s so they
 * show up in DevTools performance traces.
 */
export type PerfSnapshot = {
  modeEnteredAt: number | null;
  firstImageMs: number | null;
  imagesLoaded: number;
  lastImageLoadedMs: number | null;
};

const state: PerfSnapshot = {
  modeEnteredAt: null,
  firstImageMs: null,
  imagesLoaded: 0,
  lastImageLoadedMs: null,
};

let installed = false;
// IMAGE_LOADED can fire more than once per image (e.g. thumbnails, re-decodes);
// count each imageId once so imagesLoaded matches the slice count.
const seenImageIds = new Set<string>();

function publish() {
  (window as any).__LENIEWER_PERF__ = { ...state };
}

/** The engine also reports the drawing of an empty viewport. */
function showsImage(viewportId?: string): boolean {
  const viewport: any = viewportId && getEnabledElementByViewportId(viewportId)?.viewport;
  if (!viewport) return false;
  if (viewport.getCornerstoneImage) return !!viewport.getCornerstoneImage();
  return (viewport.getAllVolumeIds?.() ?? []).some((id: string) =>
    (cache.getVolume(id) as any)?.imageIds?.some((imageId: string) => cache.isLoaded(imageId))
  );
}

function onImageRendered(evt: Event) {
  if (state.modeEnteredAt === null || state.firstImageMs !== null) {
    return;
  }
  if (!showsImage((evt as CustomEvent).detail?.viewportId)) return;
  state.firstImageMs = Math.round(performance.now() - state.modeEnteredAt);
  performance.mark('leniewer:first-image');
  publish();
}

function onImageLoaded(evt: Event) {
  if (state.modeEnteredAt === null) {
    return;
  }
  const imageId = (evt as CustomEvent)?.detail?.image?.imageId;
  if (imageId) {
    if (seenImageIds.has(imageId)) {
      return;
    }
    seenImageIds.add(imageId);
  }
  state.imagesLoaded += 1;
  state.lastImageLoadedMs = Math.round(performance.now() - state.modeEnteredAt);
  publish();
}

/** Installs global listeners once. Safe to call repeatedly. */
export function installPerfTelemetry() {
  if (installed) {
    return;
  }
  installed = true;
  // IMAGE_RENDERED is dispatched on each viewport element and does not bubble,
  // so listen in the capture phase at the document level.
  document.addEventListener(Enums.Events.IMAGE_RENDERED, onImageRendered, true);
  eventTarget.addEventListener(Enums.Events.IMAGE_LOADED, onImageLoaded);
  publish();
}

/** Resets counters; call when a study is opened (mode enter). */
export function markStudyOpen() {
  state.modeEnteredAt = performance.now();
  state.firstImageMs = null;
  state.imagesLoaded = 0;
  state.lastImageLoadedMs = null;
  seenImageIds.clear();
  performance.mark('leniewer:study-open');
  publish();
}

export function getPerfSnapshot(): PerfSnapshot {
  return { ...state };
}
