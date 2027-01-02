/** Sizes of the tool ring in px, and where things in it are. The six places go clockwise from the top. */
export const RING = { size: 232, core: 64, place: 64, reach: 80, clear: 8 };
export const PLACES = 6;
/** The round button in the middle, counted after the places. */
export const CENTRE = PLACES;

export type Area = { left: number; top: number; width: number; height: number };

/** The middle of a place, from the middle of the ring. */
export function placeOffset(i: number) {
  const angle = (i / PLACES) * 2 * Math.PI;
  return { x: Math.round(RING.reach * Math.sin(angle)), y: Math.round(-RING.reach * Math.cos(angle)) };
}

/** What lies under a point, given from the middle of the ring: each place owns its whole sixth. */
export function placeAt(x: number, y: number): number | null {
  const away = Math.hypot(x, y);
  if (away > RING.size / 2) return null;
  if (away <= RING.core / 2) return CENTRE;
  return (Math.round((Math.atan2(x, -y) / (2 * Math.PI)) * PLACES) + PLACES) % PLACES;
}

/** Top left of a box centred on a point and moved in, so that it keeps clear of the edge of the images. */
export function boxAround(area: Area, x: number, y: number, width: number, height: number) {
  const inside = (at: number, from: number, room: number, size: number) => Math.max(from + RING.clear, Math.min(at - size / 2, from + room - size - RING.clear));
  return { left: inside(x, area.left, area.width, width), top: inside(y, area.top, area.height, height) };
}

export const ringFits = (area: Area) => Math.min(area.width, area.height) >= RING.size + 2 * RING.clear;

/** The next place for a key, or undefined when the key does not move. */
export function placeForKey(key: string, at: number | null): number | undefined {
  const all = PLACES + 1;
  if (key === 'Home') return 0;
  if (key === 'End') return CENTRE;
  if (key === 'ArrowRight' || key === 'ArrowDown') return at === null ? 0 : (at + 1) % all;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return at === null ? CENTRE : (at + all - 1) % all;
  return undefined;
}
