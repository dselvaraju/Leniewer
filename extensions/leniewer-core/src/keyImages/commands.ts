import { metaData } from '@cornerstonejs/core';
import { frameOf, manyFrames, placeOf } from './frames';
import { keyImageStore } from './keyImageStore';
import { saveKeyImagesToArchive } from './keyImageSync';

export function getKeyImageActions({ servicesManager, extensionManager }) {
  const notify = (message: string, type = 'info') =>
    servicesManager.services.uiNotificationService?.show({ title: 'Key images', message, type, duration: 2500, allowDuplicates: true });

  return {
    /** Flag or unflag the image shown in the active viewport (K). */
    leniewerToggleKeyImage: () => {
      const { viewportGridService, cornerstoneViewportService, displaySetService } = servicesManager.services;
      const viewportId = viewportGridService.getActiveViewportId();
      const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
      const imageId: string | undefined = viewport?.getCurrentImageId?.();
      const imageIndex: number = viewport?.getCurrentImageIdIndex?.() ?? 0;
      const displaySetInstanceUID = viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0];
      const ds = displaySetInstanceUID && displaySetService.getDisplaySetByUID(displaySetInstanceUID);
      // Reformatted (MPR/3D) planes are not stored images.
      const isVolume = typeof viewport?.setBlendMode === 'function';
      if (isVolume && !(imageId && ds?.images?.some?.(i => i.imageId === imageId))) {
        notify('Key images are flagged on original images. Switch back to the stack view.', 'warning');
        return;
      }
      if (!imageId || !ds) {
        notify('Open an image first.', 'warning');
        return;
      }
      const inst = metaData.get('instance', imageId) ?? {};
      const flagged = keyImageStore.toggle({
        imageId,
        imageIndex,
        displaySetInstanceUID,
        studyInstanceUid: inst.StudyInstanceUID ?? ds.StudyInstanceUID,
        seriesInstanceUid: inst.SeriesInstanceUID ?? ds.SeriesInstanceUID,
        sopInstanceUid: inst.SOPInstanceUID ?? imageId,
        instanceNumber: inst.InstanceNumber,
        ...(manyFrames(inst) ? { frame: frameOf(imageId) ?? imageIndex + 1 } : {}),
        seriesDescription: ds.SeriesDescription,
        seriesNumber: ds.SeriesNumber,
        modality: ds.Modality,
        studyDate: inst.StudyDate ?? ds.StudyDate,
        flaggedAt: new Date().toISOString(),
      });
      servicesManager.services.toolbarService?.refreshToolbarState?.({ viewportId });
      // No toast: the on-image marker and the lit button confirm it without
      // covering the image number.
      void flagged;
    },

    /** Save the open studies' key images to the archive as Key Object Selections. */
    leniewerSaveKeyImages: async () => {
      const studyUids = Array.from(
        new Set(servicesManager.services.displaySetService.getActiveDisplaySets().map(d => d.StudyInstanceUID))
      ) as string[];
      try {
        const saved = await saveKeyImagesToArchive({ extensionManager }, studyUids);
        if (!saved) return;
        if (saved.length) {
          notify(
            saved.length === 1 ? 'Key images saved to the archive.' : `Key images saved for ${saved.length} studies.`,
            'success'
          );
        } else {
          notify('Nothing new to save.');
        }
      } catch (e) {
        notify(`Could not save key images: ${(e as Error)?.message ?? 'the archive refused them'}.`, 'error');
      }
    },

    /** Show a key image: load its series in the active viewport at that image. */
    leniewerShowKeyImage: ({ imageId }: { imageId: string }) => {
      const k = keyImageStore.list().find(x => x.imageId === imageId);
      if (!k) return;
      const { viewportGridService, displaySetService, cornerstoneViewportService } = servicesManager.services;
      // The pane it was flagged in first: one series can be shown as several.
      const flaggedIn = displaySetService.getDisplaySetByUID(k.displaySetInstanceUID);
      const place = placeOf([flaggedIn, ...displaySetService.getActiveDisplaySets()].filter(Boolean), k.seriesInstanceUid, k.sopInstanceUid, k.frame ?? frameOf(k.imageId));
      if (!place) {
        notify('That series is not loaded in this session.', 'warning');
        return;
      }
      const viewportId = viewportGridService.getActiveViewportId();
      const { ds, index } = place;
      // Same series already on screen: just move to the image.
      const shown = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
      const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
      if (shown[0] === ds.displaySetInstanceUID && typeof viewport?.setImageIdIndex === 'function') {
        const own = viewport.getImageIds?.().indexOf(k.imageId) ?? -1;
        viewport.setImageIdIndex(own < 0 ? index : own);
        return;
      }
      viewportGridService.setDisplaySetsForViewport({
        viewportId,
        displaySetInstanceUIDs: [ds.displaySetInstanceUID],
        viewportOptions: { initialImageOptions: { index } },
      });
    },
  };
}
