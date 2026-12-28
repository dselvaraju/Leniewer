import React, { useSyncExternalStore } from 'react';
import { keyImageStore } from './keyImageStore';
import { Icon } from '../ui';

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
