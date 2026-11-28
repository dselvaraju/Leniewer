import React, { useSyncExternalStore } from 'react';
import { keyImageStore } from './keyImageStore';
import { Icon } from '../ui';

/** Amber: the one colour reserved for key images, distinct from the Iris accent. */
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
      className="lw-key-badge"
      style={{ color: KEY_COLOR, background: 'rgba(251, 191, 36, 0.18)' }}
    >
      <Icon name="star" size={12} />
      Key image
    </span>
  );
}

export const keyImageBadgeItem = {
  id: 'LeniewerKeyImageBadge',
  title: 'Key image',
  contentF: props => <KeyImageBadge viewportId={props.viewportId} servicesManager={props.servicesManager} />,
};
