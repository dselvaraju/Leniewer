/** How this workstation arranges the reading screen. Remembered, except the focus view. */
export type Screen = {
  /** Film strip; follows the width of the window until the reader chooses. */
  strip: 'narrow' | 'wide' | null;
  stripW: number;
  card: boolean;
  cardW: number | null;
  cardTab: string;
};

export const STRIP = { narrow: 168, wide: 264, min: 232, max: 420 };
export const CARD = { usual: 320, small: 288, min: 260, max: 520 };
/** From this width on there is room for the wide strip. */
export const WIDE_FROM = 1600;

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** The arrangement of the earlier screen: thumbnails only becomes narrow, a changed width wide. */
export function fromOldLayout(old: any): Partial<Screen> {
  if (!old || typeof old !== 'object') return {};
  const out: Partial<Screen> = {};
  if (old.trayCompact) out.strip = 'narrow';
  else if (typeof old.trayW === 'number' && old.trayW !== 248) {
    out.strip = 'wide';
    out.stripW = clamp(old.trayW, STRIP.min, STRIP.max);
  }
  if (typeof old.inspectorW === 'number' && old.inspectorW !== 320) out.cardW = clamp(old.inspectorW, CARD.min, CARD.max);
  if (old.inspectorOpen === true) out.card = true;
  return out;
}

export const stripWidth = (s: Screen, width: number) => {
  const wide = s.strip ? s.strip === 'wide' : width >= WIDE_FROM;
  return wide ? s.stripW : STRIP.narrow;
};
export const cardWidth = (s: Screen, width: number) => s.cardW ?? (width < 1280 ? CARD.small : CARD.usual);

/** Narrower than this, the panels are away and open one at a time from the dock. */
export const SMALL_UNDER = 1024;
