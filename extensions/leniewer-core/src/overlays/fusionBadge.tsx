import React from 'react';

/**
 * Top-right viewport overlay item that names the layers of a fused view, so a
 * reader never mistakes the overlaid PET's window/level for the CT's.
 */
export const fusionBadgeItem = {
  id: 'LeniewerFusionBadge',
  title: 'Fused layers',
  contentF: ({ viewportId, servicesManager }) => {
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
        className="flex flex-col items-end gap-0.5 text-[11px] leading-tight"
        title="Window/level and the colour bar apply to the overlaid layer"
      >
        <span className="bg-primary/20 text-primary rounded px-1.5 py-0.5 font-medium">
          {top.Modality} on {base.Modality}
        </span>
        <span className="text-foreground/80">{top.SeriesDescription || top.Modality} (overlay)</span>
        <span className="text-foreground/60">W/L shown: {top.Modality}</span>
      </div>
    );
  },
};
