import { metaData, utilities as csUtils } from '@cornerstonejs/core';

type Range = { lower: number; upper: number };

const short = (v: number) => String(Number(v.toFixed(Math.abs(v) < 1 ? 2 : 1)));

/** A PET window as readers know it: from and to, in SUV when the values are SUV. */
export const uptakeText = ({ lower, upper }: Range, suv: boolean) => `${suv ? 'SUV ' : ''}${short(lower)} to ${short(upper)}`;

export const levelText = (width: number, center: number) => `W ${width.toFixed(0)} L ${center.toFixed(0)}`;

export const isUptake = (displaySet: any) => ['PT', 'NM'].includes(displaySet?.Modality);

export function hasSuv(displaySet: any): boolean {
  const imageId = displaySet?.imageIds?.[0] ?? displaySet?.images?.[0]?.imageId;
  return !!imageId && Number((metaData.get('scalingModule', imageId) as any)?.suvbw) > 0;
}

/** The window of a pane; on a fused pane that of each layer, under its own name. */
export function windowText({ servicesManager, viewportId, voi }: any): string {
  const { viewportGridService, displaySetService, cornerstoneViewportService } = servicesManager.services;
  const sets = (viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [])
    .map((uid: string) => displaySetService.getDisplaySetByUID(uid))
    .filter((ds: any) => ds && !ds.isOverlayDisplaySet);
  if (sets.length > 1) {
    const vp = cornerstoneViewportService.getCornerstoneViewport(viewportId);
    const lines = sets.map((ds: any) => {
      const actor = vp?.getActors?.().find((a: any) => String(a.referencedId ?? a.uid).includes(ds.displaySetInstanceUID));
      const range: Range | undefined = actor && vp.getProperties(actor.referencedId)?.voiRange;
      if (!range) return '';
      if (isUptake(ds)) return `${ds.Modality} ${uptakeText(range, hasSuv(ds))}`;
      const { windowWidth, windowCenter } = csUtils.windowLevel.toWindowLevel(range.lower, range.upper);
      return `${ds.Modality} ${levelText(windowWidth, windowCenter)}`;
    });
    return lines.filter(Boolean).join(' · ');
  }
  const { windowWidth, windowCenter } = voi ?? {};
  if (typeof windowWidth !== 'number' || typeof windowCenter !== 'number') return '';
  if (isUptake(sets[0])) return uptakeText(csUtils.windowLevel.toLowHighRange(windowWidth, windowCenter), hasSuv(sets[0]));
  return levelText(windowWidth, windowCenter);
}
