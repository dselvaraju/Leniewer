import { metaData } from '@cornerstonejs/core';
import { keyImageStore } from './keyImageStore';

export function getKeyImageActions({ servicesManager }) {
  const notify = (message: string, type = 'info') =>
    servicesManager.services.uiNotificationService?.show({ title: 'Key images', message, type, duration: 2500 });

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
      if (!imageId || !ds) {
        notify('Open an image first.', 'warning');
        return;
      }
      if (typeof viewport.setBlendMode === 'function' && !ds.images?.some?.(i => i.imageId === imageId)) {
        // Reformatted (MPR/3D) planes are not stored images.
        notify('Key images are flagged on original images. Switch back to the stack view.', 'warning');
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
        seriesDescription: ds.SeriesDescription,
        seriesNumber: ds.SeriesNumber,
        modality: ds.Modality,
        flaggedAt: new Date().toISOString(),
      });
      servicesManager.services.toolbarService?.refreshToolbarState?.({ viewportId });
      notify(flagged ? 'Image flagged as key image.' : 'Key image flag removed.');
    },

    /** Show a key image: load its series in the active viewport at that image. */
    leniewerShowKeyImage: ({ imageId }: { imageId: string }) => {
      const k = keyImageStore.list().find(x => x.imageId === imageId);
      if (!k) return;
      const { viewportGridService, displaySetService, cornerstoneViewportService } = servicesManager.services;
      const ds =
        displaySetService.getDisplaySetByUID(k.displaySetInstanceUID) ??
        displaySetService.getActiveDisplaySets().find(d => d.SeriesInstanceUID === k.seriesInstanceUid);
      if (!ds) {
        notify('That series is not loaded in this session.', 'warning');
        return;
      }
      const viewportId = viewportGridService.getActiveViewportId();
      const index = Math.max(0, ds.images?.findIndex?.(i => i.imageId === k.imageId) ?? k.imageIndex);
      // Same series already on screen: just move to the image.
      const shown = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
      const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportId);
      if (shown[0] === ds.displaySetInstanceUID && typeof viewport?.setImageIdIndex === 'function') {
        viewport.setImageIdIndex(index);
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
