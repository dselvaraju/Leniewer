import React, { useSyncExternalStore } from 'react';
import { keyImageStore } from './keyImageStore';

/** Amber: the one colour reserved for key images, distinct from the cyan accent. */
export const KEY_COLOR = '#fbbf24';

/** Top-right overlay marker shown while the current image is a key image. */
export function KeyImageBadge({ viewportId, servicesManager }) {
  useSyncExternalStore(keyImageStore.subscribe, keyImageStore.getVersion);
  const viewport = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(viewportId);
  const imageId = viewport?.getCurrentImageId?.();
  if (!keyImageStore.has(imageId)) return null;
  return (
    <span
      data-cy="leniewer-key-image-badge"
      className="rounded px-1.5 py-0.5 text-[11px] font-medium"
      style={{ color: KEY_COLOR, background: 'rgba(251, 191, 36, 0.18)' }}
    >
      ★ Key image
    </span>
  );
}

export const keyImageBadgeItem = {
  id: 'LeniewerKeyImageBadge',
  title: 'Key image',
  contentF: props => <KeyImageBadge viewportId={props.viewportId} servicesManager={props.servicesManager} />,
};
