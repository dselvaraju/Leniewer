import { Enums as csEnums, eventTarget, getEnabledElements } from '@cornerstonejs/core';

/**
 * Colours of a PET (or NM) series laid over CT or MR. The engine paints the
 * layer with a rainbow at one flat strength, so tissue without uptake gets a
 * dark red veil. Here a layer starts in hot iron, and its strength follows the
 * uptake: nothing at the bottom of the PET window, the full blend from 40% of
 * the window up. The ramp moves with the PET's own window.
 */

export const OVERLAY_COLORMAP = 'hot_iron';
export const OVERLAY_BLEND = 0.6;
const FULL_AT = 0.4;
// Half the depth, in mm, of the slice taken from a fused layer. The engine's
// 0.05 is so thin that rounding changes how strongly the layer is painted, and a
// blend of 60% came out near 10%. Still far thinner than a PET voxel. Only the
// cutting planes move: a slab set on the viewport would change its slice count.
const HALF_DEPTH = 1;

export type RampPoint = { value: number; opacity: number };
type Range = { lower: number; upper: number };

export function uptakeRamp(range?: Range | null): RampPoint[] | undefined {
  if (!range || !Number.isFinite(range.lower) || !Number.isFinite(range.upper) || range.upper <= range.lower) return undefined;
  const { lower, upper } = range;
  return [
    { value: lower, opacity: 0 },
    { value: lower + FULL_AT * (upper - lower), opacity: 1 },
    { value: upper, opacity: 1 },
  ];
}

export type OverlayColours = { name: string; opacity: number };
type Layer = OverlayColours & { applied?: string; opened?: Range };

// What each fused layer should look like. The engine stamps its own rainbow on
// a layer whenever it mounts it, so what the reader chose is kept here.
const layers = new Map<string, Layer>();
const keyOf = (vp: any, volumeId: string) => `${vp.id}|${volumeId}`;

/** Blend and colour map of a fused layer. */
export const overlayColours = (vp: any, volumeId: string): OverlayColours =>
  layers.get(keyOf(vp, volumeId)) ?? { name: OVERLAY_COLORMAP, opacity: OVERLAY_BLEND };

const actorOf = (vp: any, volumeId: string) => vp.getActors().find((a: any) => String(a.referencedId ?? a.uid) === volumeId);

/** Gives a fused layer the depth above; a thicker slab (MIP) stays as it is. */
function deepen(vp: any, entry: any) {
  if (entry.slabThickness >= HALF_DEPTH) return;
  const planes = entry.actor?.getMapper?.()?.getClippingPlanes?.() ?? [];
  if (planes.length < 2) return;
  const { viewPlaneNormal: n, focalPoint: f } = vp.getCamera();
  [-HALF_DEPTH, HALF_DEPTH].forEach((d, i) => planes[i].setOrigin([f[0] + d * n[0], f[1] + d * n[1], f[2] + d * n[2]]));
}

/** Makes a blend of 60% paint at 60%, whatever the scan's spacing. */
function trueStrength(vp: any, volumeId: string) {
  const entry = actorOf(vp, volumeId);
  const mapper = entry?.actor?.getMapper?.();
  if (!mapper?.getSampleDistance) return;
  const mip = (vp.getBlendMode?.() ?? csEnums.BlendModes.COMPOSITE) !== csEnums.BlendModes.COMPOSITE;
  const depth = 2 * Math.max(entry.slabThickness ?? 0, HALF_DEPTH);
  entry.actor.getProperty().setScalarOpacityUnitDistance(0, mip ? mapper.getSampleDistance() : depth);
  deepen(vp, entry);
}

/** What the engine paints with now, to notice when it changed by itself. */
function painted(vp: any, volumeId: string) {
  const { colormap, voiRange } = vp.getProperties(volumeId) ?? {};
  return JSON.stringify([actorOf(vp, volumeId)?.slabThickness, vp.getBlendMode?.(), colormap?.name, colormap?.opacity, colormap?.opacityMapping, voiRange?.lower, voiRange?.upper]);
}

/**
 * Sets properties of one layer. The first call on a viewport makes its
 * properties the ones Reset gives every layer, which would paint the CT in the
 * PET's colours, so that is undone.
 */
function setLayer(vp: any, volumeId: string, properties: any) {
  const defaults = vp.globalDefaultProperties;
  vp.setProperties(properties, volumeId);
  if (defaults == null) vp.globalDefaultProperties = defaults;
}

/** The window of a fused layer, and the one it opened with. */
export function overlayWindow(vp: any, volumeId: string): { now?: Range; opened?: Range } {
  const now = vp.getProperties(volumeId)?.voiRange;
  return { now, opened: layers.get(keyOf(vp, volumeId))?.opened ?? now };
}

/** Moves the top of a fused layer's window; its colours follow. */
export function setOverlayTop(vp: any, volumeId: string, upper: number) {
  const { now } = overlayWindow(vp, volumeId);
  if (!now || upper <= now.lower) return;
  setLayer(vp, volumeId, { voiRange: { lower: now.lower, upper } });
  setOverlayColours(vp, volumeId);
}

/** Gives every fused layer of a pane the window it opened with, as Reset does for the CT. */
export function resetOverlayWindows(vp: any) {
  for (const { referencedId, uid } of (vp?.getActors?.() ?? []).slice(1)) {
    const volumeId = String(referencedId ?? uid);
    const opened = layers.get(keyOf(vp, volumeId))?.opened;
    if (!opened) continue;
    setLayer(vp, volumeId, { voiRange: opened });
    setOverlayColours(vp, volumeId);
  }
}

/** Paints a fused layer; what is left out stays as it is. */
export function setOverlayColours(vp: any, volumeId: string, next: Partial<OverlayColours> = {}) {
  const { name, opacity } = { ...overlayColours(vp, volumeId), ...next };
  const range = vp.getProperties(volumeId)?.voiRange;
  const layer: Layer = { name, opacity, opened: layers.get(keyOf(vp, volumeId))?.opened ?? range };
  layers.set(keyOf(vp, volumeId), layer);
  const opacityMapping = uptakeRamp(range);
  setLayer(vp, volumeId, { colormap: { name, opacity, ...(opacityMapping && { opacityMapping }) } });
  trueStrength(vp, volumeId);
  layer.applied = painted(vp, volumeId);
  vp.render();
}

/** Keeps every PET or NM layer over another series in these colours, also after the engine mounts it again or its window changes. */
export function installPetColours({ servicesManager }: any) {
  const { displaySetService } = servicesManager.services;
  const busy = new WeakSet<object>();

  const check = (vp: any) => {
    if (!vp || busy.has(vp) || typeof vp.getAllVolumeIds !== 'function' || vp.type === csEnums.ViewportType.VOLUME_3D) return;
    const fused = (vp.getActors?.() ?? []).slice(1);
    if (!fused.length) return;
    const uptake = displaySetService.getActiveDisplaySets().filter((ds: any) => ['PT', 'NM'].includes(ds.Modality));
    for (const actor of fused) {
      const volumeId = String(actor.referencedId ?? actor.uid);
      if (!uptake.some((ds: any) => volumeId.includes(ds.displaySetInstanceUID))) continue;
      const applied = layers.get(keyOf(vp, volumeId))?.applied;
      if (applied && applied === painted(vp, volumeId)) continue;
      busy.add(vp);
      try {
        setOverlayColours(vp, volumeId);
      } finally {
        busy.delete(vp);
      }
    }
  };

  const events = [
    csEnums.Events.VOLUME_VIEWPORT_NEW_VOLUME,
    csEnums.Events.VOI_MODIFIED,
    csEnums.Events.COLORMAP_MODIFIED,
    csEnums.Events.IMAGE_RENDERED,
  ];
  const elements = new Map<HTMLElement, () => void>();
  const watch = (element?: HTMLElement) => {
    if (!element || elements.has(element)) return;
    const onEvent = () => check(getEnabledElements().find(e => e.viewport?.element === element)?.viewport);
    // The engine sets the planes again on every slice.
    const onPlanes = (evt: any) => {
      const { actorEntry, viewport } = evt.detail;
      if (layers.has(keyOf(viewport, String(actorEntry.referencedId ?? actorEntry.uid)))) deepen(viewport, actorEntry);
    };
    events.forEach(name => element.addEventListener(name, onEvent));
    element.addEventListener(csEnums.Events.CLIPPING_PLANES_UPDATED, onPlanes);
    elements.set(element, () => {
      events.forEach(name => element.removeEventListener(name, onEvent));
      element.removeEventListener(csEnums.Events.CLIPPING_PLANES_UPDATED, onPlanes);
    });
  };
  const onEnabled = (evt: any) => watch(evt.detail?.element);
  const onDisabled = (evt: any) => {
    elements.get(evt.detail?.element)?.();
    elements.delete(evt.detail?.element);
  };
  eventTarget.addEventListener(csEnums.Events.ELEMENT_ENABLED, onEnabled);
  eventTarget.addEventListener(csEnums.Events.ELEMENT_DISABLED, onDisabled);
  getEnabledElements().forEach(e => watch(e.viewport?.element));
  return () => {
    eventTarget.removeEventListener(csEnums.Events.ELEMENT_ENABLED, onEnabled);
    eventTarget.removeEventListener(csEnums.Events.ELEMENT_DISABLED, onDisabled);
    elements.forEach(stop => stop());
    elements.clear();
    layers.clear();
  };
}
