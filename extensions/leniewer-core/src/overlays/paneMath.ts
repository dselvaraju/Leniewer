/** Where text goes in a pane, worked out from sizes and positions alone. */
export type Side = 'left' | 'right' | 'top' | 'bottom';
type Point = ArrayLike<number>;

/**
 * The side of the pane away from the chest wall, as the image is drawn now:
 * from the middle of the chest edge to the middle of the edge across from it.
 */
export function airSide(chest: Point, away: Point): Side {
  const dx = away[0] - chest[0];
  const dy = away[1] - chest[1];
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'bottom' : 'top';
}

/** Room beside an X-ray or ultrasound without which no text goes there. */
export const SIDE_TEXT = 160;
/** From the edge of the pane to the text, and from the text to the image. */
export const SIDE_EDGES = 18;

/** Room needed beside an image. Text breaks to fit it; a tag (`unbroken`, widths) does not. */
export const sideNeed = (unbroken: number[] = []): number => Math.max(SIDE_TEXT, Math.ceil(Math.max(0, ...unbroken)) + SIDE_EDGES);

/** One line of text above and one below, together. */
export const LINE_TEXT = 56;

export type TextPlace = {
  place: 'sides' | 'lines';
  /** Room on each side of the image at its opening size. */
  free: number;
  /** Opening size as a part of the size that fills the pane. */
  scale: number;
};

/**
 * Text of an X-ray or ultrasound: beside the image when there is room, else in
 * a line above and a line below, with the image opened that much shorter.
 */
export function textPlace(pane: { width: number; height: number }, image: { width: number; height: number }, lines = LINE_TEXT, side = SIDE_TEXT): TextPlace {
  const full = Math.min(pane.width / image.width, pane.height / image.height);
  if (!Number.isFinite(full) || full <= 0) return { place: 'lines', free: 0, scale: 1 };
  const beside = (size: number) => Math.max(0, (pane.width - image.width * size) / 2);
  if (beside(full) >= side) return { place: 'sides', free: beside(full), scale: 1 };
  const fitted = Math.min(full, Math.max(pane.height - lines, pane.height / 2) / image.height);
  return { place: 'lines', free: beside(fitted), scale: fitted / full };
}

/** Screen pixels for each image pixel, in percent: 100 shows the image at its own size. The height is that of the canvas, in the pixels of the screen. */
export const zoomPercent = (paneHeight: number, parallelScale: number, spacing: number): number | undefined => {
  const v = (paneHeight / (2 * parallelScale)) * spacing * 100;
  return Number.isFinite(v) && v > 0 ? Math.round(v) : undefined;
};
