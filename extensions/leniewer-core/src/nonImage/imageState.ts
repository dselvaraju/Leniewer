import { cache, Enums } from '@cornerstonejs/core';
import { imageProblem, volumeState, volumeText, gapText, VolumeCount } from './data/imageProblem';
import { OpenProblem } from './data/problem';
import { canDrawImages, noGraphics } from './graphics';
import { countVolume, volumesOf } from './volumeGaps';

/** Images that did not load, and why. */
export const failed = new Map<string, OpenProblem>();
/** Images wanted on screen and not there yet: since when, and when data last came. */
const waiting = new Map<string, { since: number; heard: number }>();

/** A picture that comes at once needs no loading state. */
const QUIET_MS = 400;
/** Product choice from the brief: after this long without data, say that loading failed. */
const NO_ANSWER_MS = 30_000;

export type StackState = {
  imageIds: string[];
  /** The image asked for, which is not the one on screen until it has loaded. */
  index: number;
  imageId: string;
  onScreen: boolean;
};

export function stackState(viewport: any): StackState | undefined {
  if (typeof viewport?.setStack !== 'function') return undefined;
  const imageIds: string[] = viewport.getImageIds?.() ?? [];
  const index: number = viewport.getTargetImageIdIndex?.() ?? viewport.getCurrentImageIdIndex?.() ?? 0;
  const imageId = imageIds[index];
  if (!imageId) return undefined;
  return { imageIds, index, imageId, onScreen: viewport.getCornerstoneImage?.()?.imageId === imageId };
}

/** What to show over a stack. Undefined when the image is there, or has only just been asked for. */
export function stackProgress({ imageId, onScreen }: StackState): 'loading' | OpenProblem | undefined {
  if (onScreen) {
    waiting.delete(imageId);
    return undefined;
  }
  const now = Date.now();
  const w = waiting.get(imageId) ?? { since: now, heard: now };
  waiting.set(imageId, w);
  if (!failed.has(imageId) && now - w.heard > NO_ANSWER_MS) failed.set(imageId, imageProblem('no answer'));
  return failed.get(imageId) ?? (now - w.since > QUIET_MS ? 'loading' : undefined);
}

export const heardFrom = (imageId: string) => {
  const w = waiting.get(imageId);
  if (w) w.heard = Date.now();
};

export const stopWaiting = (imageId: string) => void waiting.delete(imageId);

export function askAgain(viewport: any, { imageIds, imageId, index }: StackState) {
  failed.delete(imageId);
  waiting.set(imageId, { since: 0, heard: Date.now() });
  // A request that hangs would be handed back as it is.
  if (cache.getImageLoadObject(imageId)) cache.removeImageLoadObject(imageId, { force: true });
  viewport.setStack(imageIds, index).catch(() => {}); // a new failure is reported by the load-failed event
}

/** The clock runs only for what is on screen: a slice scrolled past may never have been asked for. */
export const onlyWanted = (wanted: Set<string>) => waiting.forEach((_, id) => wanted.has(id) || waiting.delete(id));

export function forgetImages() {
  failed.clear();
  waiting.clear();
}

export const imageName = (imageIds: string[], index: number, modality = '') =>
  `${modality} image${imageIds.length > 1 ? ` ${index + 1} of ${imageIds.length}` : ''}`.trim();

export const incompleteText = (counts: VolumeCount[]): string[] => {
  const shown = counts.filter(c => volumeState(c) !== 'complete');
  return shown.length ? [...shown.map(volumeText), gapText(shown)] : [];
};

/**
 * Whether the picture in a viewport may leave the viewer. `refuse`: it is not
 * the image it would be labelled as. `warnings`: parts are missing, which has
 * to be written on the picture.
 */
export function pictureState(viewport: any): { refuse?: string; warnings: string[] } {
  if (!viewport) return { refuse: 'Open an image first.', warnings: [] };
  if (!canDrawImages()) return { refuse: noGraphics().message, warnings: [] };
  const stack = stackState(viewport);
  if (stack) {
    if (stack.onScreen) return { warnings: [] };
    const which = stack.imageIds.length > 1 ? `Image ${stack.index + 1} of ${stack.imageIds.length}` : 'The image';
    return {
      refuse: failed.has(stack.imageId)
        ? `${which} could not be loaded, so there is no picture of it to export.`
        : `${which} is still loading. Export it when it is on screen.`,
      warnings: [],
    };
  }
  if (!viewport.getAllVolumeIds?.()?.length) return { refuse: 'There is no image on screen to export.', warnings: [] };
  const counts = volumesOf(viewport).map(v => countVolume(v, failed, viewport));
  if (counts.length && counts.every(c => !c.have)) return { refuse: 'None of the images of this view could be loaded.', warnings: [] };
  return { warnings: incompleteText(counts) };
}

/** The last change has reached the screen. Until then the canvas still holds the picture before it. */
export const isDrawn = (viewport: any) => viewport.viewportStatus === Enums.ViewportStatus.RENDERED;
