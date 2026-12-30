import { Enums, metaData, utilities as csUtils } from '@cornerstonejs/core';
import { breastLaterality } from '../hangingProtocols/attributes';
import { chestWallIsRight } from '../hangingProtocols/mammoOrientation';
import { airSide, LINE_TEXT, Side, SIDE_EDGES, sideNeed, textPlace, zoomPercent } from './paneMath';

/** What the corner text of a pane needs to know about the picture in it. */
export type PaneState = {
  zoom?: number;
  /** Which image or slice is drawn, and of how many. */
  index?: number;
  count?: number;
  /** Mammograms: the side away from the chest wall. */
  air?: Side;
  /** X-ray and ultrasound: text beside the image, or a line above and below it. */
  place?: 'sides' | 'lines';
};

const NONE: PaneState = {};
const states = new Map<string, PaneState>();
const listeners = new Set<() => void>();
const FITTED = new Set(['CR', 'DX', 'US']);

export const paneState = {
  get: (viewportId: string) => states.get(viewportId) ?? NONE,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};

const isStack = (viewport: any) => typeof viewport?.setStack === 'function';
const paneOf = (viewport: any): HTMLElement | null => viewport.element?.closest?.('[data-cy=viewport-pane]') ?? null;

function airOf(viewport: any, instance: any, image: any): Side | undefined {
  if (instance?.Modality !== 'MG') return undefined;
  const chestRight = chestWallIsRight(instance) ?? breastLaterality({ instance, SeriesDescription: instance.SeriesDescription }) === 'R';
  const [cols, rows] = image.dimensions;
  const ends = [-0.5, cols - 0.5].map(x => viewport.worldToCanvas(image.imageData.indexToWorld([x, (rows - 1) / 2, 0])));
  return airSide(ends[chestRight ? 1 : 0], ends[chestRight ? 0 : 1]);
}

/** Height of the lines above and below, both counted as the taller, so the image stays centred. */
function linesHeight(pane: HTMLElement | null) {
  const heights = [...(pane?.querySelectorAll<HTMLElement>('.lw-corner--line') ?? [])].map(e => e.offsetHeight + 6);
  return Math.max(LINE_TEXT, 2 * Math.max(0, ...heights));
}

/** The opening size last given to a picture, so the reader's own zoom is left alone. */
const opened = new WeakMap<object, string>();

function openShorter(viewport: any, scale: number, key: string) {
  if (opened.get(viewport) === key) return;
  const area = 1 / scale;
  const current = viewport.options?.displayArea?.imageArea?.[0] ?? 1;
  const untouched = Math.abs(viewport.getZoom() - 1) < 0.002 && viewport.getPan().every((v: number) => Math.abs(v) < 1);
  if (!untouched) return;
  opened.set(viewport, key);
  if (Math.abs(current - area) < 0.0005) return;
  // Kept as the opening size, so Fit and Reset come back to it.
  viewport.setDisplayArea({
    type: 'FIT',
    imageArea: [area, area],
    imageCanvasPoint: { imagePoint: [0.5, 0.5], canvasPoint: [0.5, 0.5] },
    storeAsInitialCamera: true,
  });
  viewport.render();
}

function read(viewport: any): PaneState {
  const canvas = viewport.canvas as HTMLCanvasElement;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const image = viewport.getImageData?.();
  if (!image?.dimensions || !width || !height || viewport.type === Enums.ViewportType.VOLUME_3D) return NONE;
  const spacing = image.spacing ?? [1, 1, 1];
  const state: PaneState = { zoom: zoomPercent(canvas.height, viewport.getCamera().parallelScale, spacing[0]) };
  if (!isStack(viewport)) {
    // As the rail counts. The engine's own number is another one when a slab is shown.
    const slices = csUtils.getImageSliceDataForVolumeViewport(viewport);
    return slices ? { ...state, index: slices.imageIndex, count: slices.numberOfSlices } : state;
  }
  const ids: string[] = viewport.getImageIds();
  const drawn = ids.indexOf(viewport.getCornerstoneImage?.()?.imageId);
  if (drawn >= 0) Object.assign(state, { index: drawn, count: ids.length });
  const instance = metaData.get('instance', viewport.getCurrentImageId?.());
  state.air = airOf(viewport, instance, image);
  if (FITTED.has(instance?.Modality)) {
    const size = { width: image.dimensions[0] * spacing[0], height: image.dimensions[1] * spacing[1] };
    const turned = Math.round((viewport.getRotation?.() ?? 0) / 90) % 2 === 1;
    const pane = paneOf(viewport);
    const lines = linesHeight(pane);
    const tags = [...(pane?.querySelectorAll<HTMLElement>('.lw-corner .lw-vp-tag') ?? [])].map(e => e.offsetWidth);
    const { place, scale, free } = textPlace({ width, height }, turned ? { width: size.height, height: size.width } : size, lines, sideNeed(tags));
    state.place = place;
    // Lines longer than the room beside the image are broken, never drawn over it.
    pane?.style.setProperty('--lw-side', `${Math.floor(free) - SIDE_EDGES}px`);
    pane?.style.setProperty('--lw-lines', `${lines / 2}px`);
    if (!turned) openShorter(viewport, scale, [width, height, size.width, size.height, scale].map(v => v.toFixed(3)).join());
  }
  return state;
}

function apply(viewport: any) {
  const id = viewport.id;
  const next = read(viewport);
  const old = paneState.get(id);
  const pane = paneOf(viewport);
  if (pane) {
    pane.toggleAttribute('data-air', !!next.air);
    if (next.air) pane.dataset.air = next.air;
    if (next.place) pane.dataset.place = next.place;
    else delete pane.dataset.place;
  }
  if ((['zoom', 'index', 'count', 'air', 'place'] as const).every(k => old[k] === next[k])) return;
  states.set(id, next);
  listeners.forEach(l => l());
}

/** Follows every pane as its picture is drawn, resized, turned or zoomed. */
export function installPaneState({ servicesManager }: any): () => void {
  const { cornerstoneViewportService } = servicesManager.services;
  const waiting = new Set<string>();
  let frame = 0;
  const run = () => {
    frame = 0;
    const ids = [...waiting];
    waiting.clear();
    ids.forEach(id => {
      const viewport = cornerstoneViewportService.getCornerstoneViewport(id);
      if (!viewport?.element?.isConnected) return;
      try {
        apply(viewport);
      } catch {
        // Between two layouts: the next picture drawn asks again.
      }
    });
  };
  const soon = (id?: string) => {
    if (!id) return;
    waiting.add(id);
    frame ||= requestAnimationFrame(run);
  };
  const onDrawn = (e: Event) => soon((e as CustomEvent).detail?.viewportId ?? (e.target as HTMLElement)?.dataset?.viewportid);
  const onText = (e: Event) => soon((e as CustomEvent).detail);
  document.addEventListener(Enums.Events.IMAGE_RENDERED, onDrawn, true);
  window.addEventListener(TEXT_MOVED, onText);
  return () => {
    document.removeEventListener(Enums.Events.IMAGE_RENDERED, onDrawn, true);
    window.removeEventListener(TEXT_MOVED, onText);
    cancelAnimationFrame(frame);
    states.clear();
  };
}

const TEXT_MOVED = 'leniewer:pane-text';
/** The lines above and below a picture have been written: they may need more room. */
export const paneTextMoved = (viewportId: string) => window.dispatchEvent(new CustomEvent(TEXT_MOVED, { detail: viewportId }));
