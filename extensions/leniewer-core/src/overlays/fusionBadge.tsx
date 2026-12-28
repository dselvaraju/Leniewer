import React from 'react';

/**
 * Names the layers of a fused view. The window of each stands under its own
 * name in the lower corner (windowText).
 */
export function FusionBadge({ viewportId, servicesManager }: { viewportId: string; servicesManager: any }) {
  const { viewportGridService, displaySetService } = servicesManager.services;
  const uids: string[] = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
  if (uids.length < 2) return null;
  const sets = uids.map(uid => displaySetService.getDisplaySetByUID(uid)).filter(Boolean);
  const base = sets[0];
  const layers = sets.slice(1);
  if (!base || !layers.length) return null;
  const top = layers[layers.length - 1];
  return (
    <div
      data-cy="leniewer-fusion-badge"
      className="lw-fusion-badge"
    >
      <span className="lw-fusion-badge-tag">
        {top.Modality} on {base.Modality}
      </span>
      <span>{top.SeriesDescription || top.Modality} (overlay)</span>
    </div>
  );
}
