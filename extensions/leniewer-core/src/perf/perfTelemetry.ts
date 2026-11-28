import { eventTarget, Enums } from '@cornerstonejs/core';

/**
 * Lightweight performance telemetry for the Leniewer viewer.
 *
 * Records, per study open:
 *  - firstImageMs: mode enter -> first CORNERSTONE_IMAGE_RENDERED on any viewport
 *  - imagesLoaded: number of images decoded into the cache since mode enter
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

function publish() {
  (window as any).__LENIEWER_PERF__ = { ...state };
}

function onImageRendered() {
  if (state.modeEnteredAt === null || state.firstImageMs !== null) {
    return;
  }
  state.firstImageMs = Math.round(performance.now() - state.modeEnteredAt);
  performance.mark('leniewer:first-image');
  publish();
}

function onImageLoaded() {
  if (state.modeEnteredAt === null) {
    return;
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
  performance.mark('leniewer:study-open');
  publish();
}

export function getPerfSnapshot(): PerfSnapshot {
  return { ...state };
}
