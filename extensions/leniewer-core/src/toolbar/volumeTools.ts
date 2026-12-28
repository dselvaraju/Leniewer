import { canDrawImages, noGraphics } from '../nonImage/graphics';

/** MPR, 3D and the like build a volume. A single projection has none. */
export const NO_VOLUME = 'Needs a CT, MR or other series of parallel slices. This series can’t be turned into a volume.';

const activeDisplaySets = (servicesManager: any, viewportId?: string): any[] => {
  const { viewportGridService, displaySetService } = servicesManager.services;
  const id = viewportId ?? viewportGridService.getActiveViewportId();
  const uids: string[] = (id && viewportGridService.getState().viewports?.get(id)?.displaySetInstanceUIDs) || [];
  return uids.map(uid => displaySetService.getDisplaySetByUID(uid)).filter(Boolean);
};

/** Why the active series cannot be shown as a volume, or undefined when it can. */
export function volumeRefusal(servicesManager: any, viewportId?: string): string | undefined {
  if (!canDrawImages()) return noGraphics().message;
  const [base] = activeDisplaySets(servicesManager, viewportId);
  if (!base) return 'Open an image series first.';
  // A segmentation or other result drawn on a series says nothing of the series itself.
  return base.isReconstructable || base.isOverlayDisplaySet ? undefined : NO_VOLUME;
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

/**
 * With no active viewport a series is sent to a viewport without a name, on
 * which the engine stops for good and the page goes blank. Send it to the
 * first viewport there is.
 */
export function keepGridTargets(viewportGridService: any) {
  const original = viewportGridService.setDisplaySetsForViewports;
  if (!original || original[WRAPPED]) return;
  const wrapped = function (this: unknown, updates: any[], ...rest: unknown[]) {
    const first = [...(viewportGridService.getState().viewports?.keys() ?? [])][0];
    const usable = (updates ?? []).map(u => (u?.viewportId ? u : { ...u, viewportId: first })).filter(u => u.viewportId);
    return usable.length ? original.call(this, usable, ...rest) : Promise.resolve();
  };
  wrapped[WRAPPED] = true;
  viewportGridService.setDisplaySetsForViewports = wrapped;
}
