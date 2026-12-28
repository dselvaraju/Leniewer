import React, { useState, useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { Button, Icon, Kbd, Tip } from '../ui';
import { keyImageStore } from './keyImageStore';
import { KEY_COLOR } from './KeyImageBadge';
import { keyImageSync } from './keyImageSync';
import { namesTwoPeople } from '../saving/whoseStudy';
import { matchOf, useOpenStudies } from '../overlays/useStudyRelation';
import { RELATION_LABEL } from '../worklist/patientMatch';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** DICOM DA (YYYYMMDD) → 28-Nov-2026, matching the banner and overlays. */
const formatDate = (d?: string) =>
  d && /^\d{8}$/.test(d) ? `${d.slice(6, 8)}-${MONTHS[Number(d.slice(4, 6)) - 1]}-${d.slice(0, 4)}` : undefined;

/** Right panel: the key images of the open studies, in flagging order. */
export function KeyImagesPanel() {
  const { servicesManager, commandsManager, extensionManager } = useSystem();
  const { displaySetService } = servicesManager.services;
  useOpenStudies(displaySetService);
  useSyncExternalStore(keyImageSync.subscribe, keyImageSync.getVersion);
  const [saving, setSaving] = useState(false);
  const studyUids = Array.from(
    new Set(displaySetService.getActiveDisplaySets().map(d => d.StudyInstanceUID))
  ) as string[];
  const items = keyImageStore.list(studyUids);
  /** As on the panes: said as soon as anything but the study being read is open. */
  const relationOf = (uid: string) => {
    const { relation } = matchOf(displaySetService, uid);
    return studyUids.length > 1 || relation !== 'current' ? relation : undefined;
  };
  const states = studyUids.map(uid => keyImageSync.state(uid));
  const unsaved = states.includes('unsaved');
  const refused = studyUids.some((uid, i) => states[i] === 'unsaved' && namesTwoPeople(uid));
  const canSave = keyImageSync.canSave(extensionManager);
  const archiveOnly = studyUids
    .filter((uid, i) => states[i] === 'archiveOnly')
    .reduce((n, uid) => n + keyImageSync.archivedCount(uid), 0);
  const save = async () => {
    setSaving(true);
    try {
      await commandsManager.run('leniewerSaveKeyImages');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="lw-keys" data-cy="leniewer-key-images-panel">
      <div className="lw-keys-head">
        <span className="lw-keys-title">
          Key images ({items.length})
        </span>
        {items.length > 0 && <Button onClick={() => keyImageStore.clear(studyUids)}>Clear</Button>}
      </div>
      {items.length === 0 ? (
        <p className="lw-set-hint">
          Press <Kbd>K</Kbd> or use Key image in the ribbon to flag the image you are looking at.
        </p>
      ) : (
        <ul className="lw-keys-list">
          {items.map(k => {
            const relation = relationOf(k.studyInstanceUid);
            return (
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
                  {relation && (
                    <span className="lw-rel" data-relation={relation} data-cy="lw-key-image-relation">{RELATION_LABEL[relation]}</span>
                  )}
                </span>
              </button>
              <Tip content="Remove key image">
                <button type="button" aria-label="Remove key image" onClick={() => keyImageStore.remove(k.imageId)} className="lw-btn lw-btn--icon lw-finding-act">
                  <Icon name="close" size={16} />
                </button>
              </Tip>
            </li>
            );
          })}
        </ul>
      )}
      {refused && canSave && (
        <p className="lw-match-note" data-relation="different" data-cy="lw-key-images-refused">
          More than one patient in one study: these key images cannot be saved to the archive. They stay on this workstation.
        </p>
      )}
      <div className="lw-keys-foot" data-cy="leniewer-key-images-archive">
        <span className="lw-set-hint" data-cy="leniewer-key-images-status">
          {statusText({ count: items.length, unsaved, canSave, archiveOnly })}
        </span>
        {unsaved && canSave && (
          <Button variant="secondary" onClick={save} disabled={saving} data-cy="leniewer-key-images-save">
            {saving ? 'Saving…' : 'Save to archive'}
          </Button>
        )}
      </div>
    </div>
  );
}

function statusText({ count, unsaved, canSave, archiveOnly }) {
  if (!canSave) return count ? 'Kept on this workstation. This archive does not accept key images.' : '';
  if (archiveOnly && !count) {
    // A KOS cannot be emptied over DICOMweb, so say plainly what other workstations will see.
    return `Removed here. The archive still has ${archiveOnly} key image${archiveOnly === 1 ? '' : 's'}.`;
  }
  if (!count) return '';
  return unsaved ? 'Not saved to the archive yet.' : 'Saved to the archive.';
}
