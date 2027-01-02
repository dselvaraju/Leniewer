import { metaData } from '@cornerstonejs/core';
import { frameOf, manyFrames, placeOf } from './frames';
import { KeyImage, keyImageStore } from './keyImageStore';
import { saveKeyImagesToArchive } from './keyImageSync';
import { showImage, Shown } from './showImage';

/** Reformatted (MPR/3D) planes are not stored images. */
export const showsPlane = (viewport: any, ds: any): boolean => {
  const imageId = viewport?.getCurrentImageId?.();
  return typeof viewport?.setBlendMode === 'function' && !(imageId && ds?.images?.some?.((i: any) => i.imageId === imageId));
};

export function getKeyImageActions({ servicesManager, commandsManager, extensionManager }) {
  const notify = (message: string, type = 'info') =>
    servicesManager.services.uiNotificationService?.show({ title: 'Key images', message, type, duration: 2500, allowDuplicates: true });

  const tell = (outcome: Shown) => {
    if (outcome === 'planes') notify('Planes show the whole series. Go back to its images to see the flagged one.');
    if (outcome === 'late') notify('That series did not open. Try it again.', 'warning');
  };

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
      if (showsPlane(viewport, ds)) {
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

    /** Show a key image: in the pane that has its series, else in the active one. */
    leniewerShowKeyImage: async ({ image }: { image: KeyImage }) => {
      const k = image && keyImageStore.find(image);
      if (!k) return;
      const { viewportGridService, displaySetService, cornerstoneViewportService } = servicesManager.services;
      // The pane it was flagged in first: one series can be shown as several.
      const flaggedIn = displaySetService.getDisplaySetByUID(k.displaySetInstanceUID);
      const place = placeOf([flaggedIn, ...displaySetService.getActiveDisplaySets()].filter(Boolean), k.seriesInstanceUid, k.sopInstanceUid, k.frame ?? frameOf(k.imageId));
      if (!place) {
        notify('That series is not loaded in this session.', 'warning');
        return;
      }
      const { ds, index, imageId } = place;
      // A pane that shows the series already, as findings do, else the active one. Planes do not show a stored image.
      const active = viewportGridService.getActiveViewportId();
      const shows = (id: string) =>
        viewportGridService.getDisplaySetsUIDsForViewport(id)?.[0] === ds.displaySetInstanceUID &&
        cornerstoneViewportService.getCornerstoneViewport(id)?.getImageIds?.().includes(imageId) &&
        typeof cornerstoneViewportService.getCornerstoneViewport(id).setBlendMode !== 'function';
      const viewportId = shows(active) ? active : ([...viewportGridService.getState().viewports.keys()].find(shows) ?? active);
      if (viewportId !== active) viewportGridService.setActiveViewportId(viewportId);
      const displaySetInstanceUIDs = [ds.displaySetInstanceUID];
      // Cine would carry on from the flagged image at once.
      const { cineService } = servicesManager.services;
      const pane = cornerstoneViewportService.getCornerstoneViewport(viewportId);
      if (pane?.element && cineService?.getState().cines?.[viewportId]?.isPlaying) {
        cineService.stopClip(pane.element, { viewportId });
        cineService.setCine({ id: viewportId, isPlaying: false });
      }
      const shown = showImage({ servicesManager, viewportId, displaySetInstanceUID: ds.displaySetInstanceUID, imageId });
      if (viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0] !== ds.displaySetInstanceUID) {
        // The engine opens a series where it was left; that place becomes the flagged image.
        commandsManager.runCommand('updateStoredPositionPresentation', { viewportId, displaySetInstanceUIDs, referencedImageId: imageId });
        await viewportGridService.setDisplaySetsForViewport({ viewportId, displaySetInstanceUIDs, viewportOptions: { initialImageOptions: { index } } });
      }
      tell(await shown);
    },
  };
}
