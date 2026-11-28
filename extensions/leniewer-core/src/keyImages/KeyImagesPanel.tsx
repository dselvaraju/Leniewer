import React, { useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { Button, Icon, Kbd, Tip } from '../ui';
import { keyImageStore } from './keyImageStore';
import { KEY_COLOR } from './KeyImageBadge';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** DICOM DA (YYYYMMDD) → 28-Nov-2026, matching the banner and overlays. */
const formatDate = (d?: string) =>
  d && /^\d{8}$/.test(d) ? `${d.slice(6, 8)}-${MONTHS[Number(d.slice(4, 6)) - 1]}-${d.slice(0, 4)}` : undefined;

/** Right panel: the key images of the open studies, in flagging order. */
export function KeyImagesPanel() {
  const { servicesManager, commandsManager } = useSystem();
  const { displaySetService } = servicesManager.services;
  useSyncExternalStore(keyImageStore.subscribe, keyImageStore.getVersion);
  const studyUids = Array.from(
    new Set(displaySetService.getActiveDisplaySets().map(d => d.StudyInstanceUID))
  ) as string[];
  const items = keyImageStore.list(studyUids);

  return (
    <div className="lw-keys" data-cy="leniewer-key-images-panel">
      <div className="lw-keys-head">
        <span className="lw-keys-title">
          Key images <span className="lw-mono">{items.length}</span>
        </span>
        {items.length > 0 && <Button onClick={() => keyImageStore.clear(studyUids)}>Clear</Button>}
      </div>
      {items.length === 0 ? (
        <p className="lw-set-hint">
          Press <Kbd>K</Kbd> or use Key image in the ribbon to flag the image you are looking at.
        </p>
      ) : (
        <ul className="lw-keys-list">
          {items.map(k => (
            <li key={k.imageId} className="lw-finding">
              <button
                type="button"
                data-cy="leniewer-key-image-entry"
                onClick={() => commandsManager.run('leniewerShowKeyImage', { imageId: k.imageId })}
                className="lw-finding-main"
              >
                <span style={{ color: KEY_COLOR, display: 'inline-flex' }}>
                  <Icon name="star" size={16} />
                </span>
                <span className="lw-finding-text">
                  <span className="lw-finding-label lw-mono">
                    {k.modality} {k.seriesNumber !== undefined ? `Se ${k.seriesNumber}` : ''} · Im {k.instanceNumber ?? k.imageIndex + 1}
                  </span>
                  <span className="lw-finding-where" data-cy="leniewer-key-image-meta">
                    {[formatDate(k.studyDate), k.seriesDescription].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </button>
              <Tip content="Remove key image">
                <button type="button" aria-label="Remove key image" onClick={() => keyImageStore.remove(k.imageId)} className="lw-btn lw-btn--icon lw-finding-act">
                  <Icon name="close" size={16} />
                </button>
              </Tip>
            </li>
          ))}
        </ul>
      )}
      <p className="lw-set-hint lw-keys-foot">
        Saved on this workstation. Saving key images to the archive comes in a later release.
      </p>
    </div>
  );
}
