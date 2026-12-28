import React, { useLayoutEffect, useRef } from 'react';

/** What the engine gives a cine control: one set for each pane while cine is on. */
export type Cine = {
  isPlaying: boolean;
  frameRate: number;
  onPlayPauseChange: (playing: boolean) => void;
  onFrameRateChange: (rate: number) => void;
  onClose: () => void;
  /** Series that change over time. */
  dynamicInfo?: { volumeId: string; dimensionGroupNumber: number; numDimensionGroups: number; label?: string } | null;
  updateDynamicInfo?: (info: { volumeId: string; dimensionGroupNumber: number }) => void;
};

const cines = new Map<string, Cine>();
const listeners = new Set<() => void>();
let version = 0;
const changed = () => {
  version++;
  listeners.forEach(l => l());
};

export const cineStore = {
  get: (viewportId?: string) => cines.get(viewportId ?? ''),
  version: () => version,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};

/** Stands in the pane where the engine draws its player, and hands the controls to the bar beside the image. */
export function CinePart(cine: Cine) {
  const ref = useRef<HTMLSpanElement>(null);
  const id = useRef('');
  const { isPlaying, frameRate, dynamicInfo } = cine;
  useLayoutEffect(() => {
    id.current = ref.current?.closest('[data-cy=viewport-pane]')?.querySelector<HTMLElement>('[data-viewportid]')?.dataset.viewportid ?? '';
    cines.set(id.current, cine);
    changed();
  }, [isPlaying, frameRate, dynamicInfo]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(
    () => () => {
      cines.delete(id.current);
      changed();
    },
    []
  );
  return <span ref={ref} hidden />;
}
