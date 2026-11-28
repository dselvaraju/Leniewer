import React, { useState, useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { Button } from '@ohif/ui-next';
import { keyImageStore } from './keyImageStore';
import { KEY_COLOR } from './KeyImageBadge';
import { keyImageSync } from './keyImageSync';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** DICOM DA (YYYYMMDD) → 28-Nov-2026, matching the banner and overlays. */
const formatDate = (d?: string) =>
  d && /^\d{8}$/.test(d) ? `${d.slice(6, 8)}-${MONTHS[Number(d.slice(4, 6)) - 1]}-${d.slice(0, 4)}` : undefined;

/** Right panel: the key images of the open studies, in flagging order. */
export function KeyImagesPanel() {
  const { servicesManager, commandsManager, extensionManager } = useSystem();
  const { displaySetService } = servicesManager.services;
  useSyncExternalStore(keyImageSync.subscribe, keyImageSync.getVersion);
  const [saving, setSaving] = useState(false);
  const studyUids = Array.from(
    new Set(displaySetService.getActiveDisplaySets().map(d => d.StudyInstanceUID))
  ) as string[];
  const items = keyImageStore.list(studyUids);
  const states = studyUids.map(uid => keyImageSync.state(uid));
  const unsaved = states.includes('unsaved');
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
    <div className="flex h-full flex-col p-3 text-[13px]" data-cy="leniewer-key-images-panel">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-muted-foreground text-[11px] uppercase tracking-[0.12em]">
          Key images ({items.length})
        </span>
        {items.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => keyImageStore.clear(studyUids)}>
            Clear
          </Button>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-muted-foreground leading-relaxed">
          Press <kbd className="border-border rounded border px-1">K</kbd> or use Key image in the ribbon to
          flag the image you are looking at.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {items.map(k => (
            <li key={k.imageId} className="group flex items-center gap-2">
              <button
                type="button"
                data-cy="leniewer-key-image-entry"
                onClick={() => commandsManager.run('leniewerShowKeyImage', { imageId: k.imageId })}
                className="hover:bg-accent text-foreground flex min-w-0 flex-1 items-center gap-2 rounded px-2 py-1.5 text-left"
              >
                <span style={{ color: KEY_COLOR }}>★</span>
                <span className="min-w-0 flex-1 truncate">
                  {k.modality} {k.seriesNumber !== undefined ? `Se ${k.seriesNumber}` : ''} · Im{' '}
                  {k.instanceNumber ?? k.imageIndex + 1}
                  <span className="text-muted-foreground block truncate text-[11px]" data-cy="leniewer-key-image-meta">
                    {[formatDate(k.studyDate), k.seriesDescription].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </button>
              <button
                type="button"
                aria-label="Remove key image"
                onClick={() => keyImageStore.remove(k.imageId)}
                className="text-muted-foreground hover:text-foreground px-1 opacity-0 group-hover:opacity-100"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 pt-3" data-cy="leniewer-key-images-archive">
        <span className="text-muted-foreground text-[11px] leading-snug" data-cy="leniewer-key-images-status">
          {statusText({ count: items.length, unsaved, canSave, archiveOnly })}
        </span>
        {unsaved && canSave && (
          <Button size="sm" onClick={save} disabled={saving} data-cy="leniewer-key-images-save">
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
