import { canDrawImages, noGraphics } from '../nonImage/graphics';

/** MPR, 3D and the like build a volume. A single projection has none. */
export const NO_VOLUME = 'Needs a CT, MR or other series of parallel slices. This series can’t be turned into a volume.';

export const UNEVEN_VOLUME = 'Slices are missing, uneven or tilted, so planes and 3D would show findings in the wrong place. Read this series slice by slice.';

const activeDisplaySets = (servicesManager: any, viewportId?: string): any[] => {
  const { viewportGridService, displaySetService } = servicesManager.services;
  const id = viewportId ?? viewportGridService.getActiveViewportId();
  const uids: string[] = (id && viewportGridService.getState().viewports?.get(id)?.displaySetInstanceUIDs) || [];
  return uids.map(uid => displaySetService.getDisplaySetByUID(uid)).filter(Boolean);
};

/** The series itself, or the one a segmentation or contour set is drawn on. */
function drawnOn(displaySetService: any, base: any): any {
  if (!base?.isOverlayDisplaySet) return base;
  return (
    displaySetService.getDisplaySetByUID(base.referencedDisplaySetInstanceUID ?? '') ??
    displaySetService
      .getActiveDisplaySets()
      .find((ds: any) => ds.StudyInstanceUID === base.StudyInstanceUID && base.referencedSeriesInstanceUID && ds.SeriesInstanceUID === base.referencedSeriesInstanceUID) ??
    base
  );
}

/** The series a volume view would show: that of the active pane, or the one a segmentation there is drawn on. */
export const volumeSeries = (servicesManager: any, viewportId?: string): any =>
  drawnOn(servicesManager.services.displaySetService, activeDisplaySets(servicesManager, viewportId)[0]);

/** Why the active series cannot be shown as a volume, or undefined when it can. */
export function volumeRefusal(servicesManager: any, viewportId?: string): string | undefined {
  if (!canDrawImages()) return noGraphics().message;
  const series = volumeSeries(servicesManager, viewportId);
  if (!series) return 'Open an image series first.';
  if (series.unevenSlices) return UNEVEN_VOLUME;
  return series.isReconstructable ? undefined : NO_VOLUME;
}

/** Hanging-protocol attribute: this series is the one to show as a volume. */
export const VOLUME_SERIES = 'leniewerVolumeSeries';
let wanted: string | undefined;
export const chooseVolumeSeries = (uid?: string) => void (wanted = uid);

/** Nothing chosen (a volume view asked for in the address): the study being read. */
export function isVolumeSeries(displaySet: any, options?: { studies?: any[] }): boolean {
  // A series the reader puts in a volume view by hand is checked without the studies.
  if (!options) return true;
  return wanted ? displaySet?.displaySetInstanceUID === wanted : displaySet?.StudyInstanceUID === options.studies?.[0]?.StudyInstanceUID;
}

export function isVolumeProtocol(hangingProtocolService: any, protocolId?: string): boolean {
  const stages: any[] = (protocolId && hangingProtocolService.getProtocolById?.(protocolId)?.stages) || [];
  return stages.some(s => s.viewports?.some((v: any) => /^volume/.test(v.viewportOptions?.viewportType ?? '')));
}

export const activeProtocolId = (hangingProtocolService: any): string | undefined =>
  hangingProtocolService.getState?.()?.protocolId;

/** Nothing on screen matched the arrangement, so there is no state to go back from. */
export const nothingHung = (viewportGridService: any): boolean =>
  ![...(viewportGridService.getState().viewports?.values() ?? [])].some((v: any) => v.displaySetInstanceUIDs?.length);

const WRAPPED = Symbol('leniewer.keepGridTargets');

/** A pane set up for a plane or a volume may be empty, and would build one from whatever is put in it. */
const drawsVolume = (viewport: any) => /^(volume|orthographic)/.test(viewport?.viewportOptions?.viewportType ?? '');

/** Every value is given: what is left out, the grid keeps from the plane (its name, and the tools of 3D). */
const AS_IMAGES = { viewportType: 'stack', orientation: 'acquisition', toolGroupId: 'default', customViewportProps: {}, syncGroups: [], presentationIds: undefined };

/**
 * With no active viewport a series is sent to a viewport without a name, on
 * which the engine stops for good and the page goes blank. Send it to the
 * first viewport there is.
 * Only a series that makes a true volume may go into a pane that builds one.
 */
export function keepGridTargets({ hangingProtocolService, viewportGridService, displaySetService, uiNotificationService }: any) {
  const original = viewportGridService.setDisplaySetsForViewports;
  if (!original || original[WRAPPED]) return;
  const wrapped = function (this: unknown, updates: any[], ...rest: unknown[]) {
    const { viewports, isHangingProtocolLayout } = viewportGridService.getState();
    const first = [...(viewports?.keys() ?? [])][0];
    // Planes or 3D as arranged. In a layout the reader chose since, a pane is for anything again.
    const arranged = isHangingProtocolLayout !== false && isVolumeProtocol(hangingProtocolService, activeProtocolId(hangingProtocolService));
    const usable = (updates ?? []).map(u => (u?.viewportId ? u : { ...u, viewportId: first })).flatMap(u => {
      if (!u.viewportId) return [];
      const pane = viewports?.get(u.viewportId);
      if (!drawsVolume(u.viewportOptions?.viewportType ? u : pane)) return [u];
      const sets = (u.displaySetInstanceUIDs ?? []).map((uid: string) => drawnOn(displaySetService, displaySetService.getDisplaySetByUID(uid))).filter((ds: any) => ds && !ds.isOverlayDisplaySet);
      const bad = sets.find((ds: any) => ds.unevenSlices) ?? sets.find((ds: any) => !ds.isReconstructable);
      if (!bad) return [u];
      // One series: shown as its images. Fused series need a volume.
      if (!arranged && u.displaySetInstanceUIDs.length === 1) {
        return [{ ...u, viewportOptions: { ...pane?.viewportOptions, ...u.viewportOptions, ...AS_IMAGES } }];
      }
      uiNotificationService?.show({ title: 'Volume view', message: bad.unevenSlices ? UNEVEN_VOLUME : NO_VOLUME, type: 'warning', duration: 8000 });
      return [];
    });
    return usable.length ? original.call(this, usable, ...rest) : Promise.resolve();
  };
  wrapped[WRAPPED] = true;
  viewportGridService.setDisplaySetsForViewports = wrapped;
}
