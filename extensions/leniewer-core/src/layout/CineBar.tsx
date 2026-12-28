import React, { useEffect, useReducer, useState, useSyncExternalStore } from 'react';
import { cineStore } from '../overlays/cine';
import { onGridChanged } from '../overlays/useStudyRelation';
import { Button } from '../ui';

const RATES = { min: 1, max: 90 };

/** Cine controls of the active pane, in a bar under the panes so that nothing stands on the image. */
export function CineBar({ servicesManager }: { servicesManager: any }) {
  const { viewportGridService } = servicesManager.services;
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => onGridChanged(viewportGridService, redraw), [viewportGridService]);
  useSyncExternalStore(cineStore.subscribe, cineStore.version);
  const cine = cineStore.get(viewportGridService.getActiveViewportId());
  const [rate, setRate] = useState(cine?.frameRate ?? 24);
  useEffect(() => setRate(cine?.frameRate ?? 24), [cine?.frameRate]);
  if (!cine) return null;
  const change = (v: number) => {
    const next = Math.max(RATES.min, Math.min(RATES.max, v));
    setRate(next);
    cine.onFrameRateChange(next);
  };
  const { dynamicInfo } = cine;
  return (
    <div className="lw-cine" role="group" aria-label="Cine" data-cy="lw-cine">
      <Button size="icon" icon={cine.isPlaying ? 'pause' : 'play'} aria-label={cine.isPlaying ? 'Pause' : 'Play'} data-cy="lw-cine-play" onClick={() => cine.onPlayPauseChange(!cine.isPlaying)} />
      <label className="lw-cine-rate">
        <span>Speed</span>
        <input type="range" min={RATES.min} max={RATES.max} value={rate} aria-label="Images a second" data-cy="lw-cine-rate" onChange={e => change(Number(e.target.value))} />
        <span className="lw-mono">{rate} images/s</span>
      </label>
      {dynamicInfo && (
        <label className="lw-cine-rate">
          <span>{dynamicInfo.label || 'Time'}</span>
          <input
            type="range"
            min={1}
            max={dynamicInfo.numDimensionGroups}
            value={dynamicInfo.dimensionGroupNumber}
            aria-label="Point in time"
            data-cy="lw-cine-time"
            onChange={e => cine.updateDynamicInfo?.({ volumeId: dynamicInfo.volumeId, dimensionGroupNumber: Number(e.target.value) })}
          />
          <span className="lw-mono">
            {dynamicInfo.dimensionGroupNumber} / {dynamicInfo.numDimensionGroups}
          </span>
        </label>
      )}
      <Button size="icon" icon="close" aria-label="Close cine" data-cy="lw-cine-close" onClick={cine.onClose} />
    </div>
  );
}
