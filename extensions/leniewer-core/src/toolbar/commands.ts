import { toggleCard, toggleFocus, toggleStrip } from '../layout/screen';
import { Enums } from '@cornerstonejs/core';
import { fusionPartner } from './fusion';
import { volumeRefusal } from './volumeTools';
import { prefs } from '../settings/prefs';
import { viewportMenuStore, whenRightClickReleased } from '../contextMenu/viewportMenuStore';

/**
 * Leniewer viewing commands that OHIF does not expose as one-click actions.
 */
export function getLeniewerViewingActions({ servicesManager, commandsManager }) {
  const notify = (title: string, message: string, type = 'info') =>
    servicesManager.services.uiNotificationService?.show({ title, message, type, duration: 4000 });

  const activeViewport = () => {
    const { viewportGridService, cornerstoneViewportService } = servicesManager.services;
    const viewportId = viewportGridService.getActiveViewportId();
    return { viewportId, viewport: cornerstoneViewportService.getCornerstoneViewport(viewportId) };
  };

  return {
    /**
     * Right-click (without drag) on a viewport. On an annotation it keeps the
     * annotation menu; anywhere else it opens the Leniewer tool menu there.
     */
    leniewerViewportRightClick: ({ nearbyToolData, event }: any = {}) => {
      if (nearbyToolData) {
        commandsManager.runCommand('showCornerstoneContextMenu', {
          requireNearbyToolData: true,
          menuId: 'measurementsContextMenu',
          nearbyToolData,
          event,
        });
        return;
      }
      const mouse = event?.detail?.event;
      const viewportId = event?.detail?.viewportId;
      if (!mouse || !viewportId) return;
      // Right-drag is zoom: open only for a press and release without movement.
      whenRightClickReleased(() => {
        const { viewportGridService } = servicesManager.services;
        if (viewportGridService.getActiveViewportId() !== viewportId) {
          viewportGridService.setActiveViewportId(viewportId);
        }
        viewportMenuStore.open({ x: mouse.clientX, y: mouse.clientY, viewportId });
      });
    },

    leniewerCloseViewportMenu: () => viewportMenuStore.close(),

    leniewerToggleStrip: () => toggleStrip(),
    leniewerToggleCard: () => toggleCard(),
    leniewerToggleFocus: () => toggleFocus(),

    leniewerToggleCornerText: () => prefs.set({ cornerText: !prefs.get().cornerText }),

    /** Toggle MIP with a thick slab on the active volume (MPR) view. */
    leniewerToggleMip: ({ slabThickness = 20 } = {}) => {
      const { viewport } = activeViewport();
      if (!viewport || typeof viewport.setBlendMode !== 'function') {
        notify('MIP', 'MIP works on MPR views. Switch to MPR first, then press MIP.');
        return;
      }
      const isMip = viewport.getBlendMode?.() === Enums.BlendModes.MAXIMUM_INTENSITY_BLEND;
      viewport.setBlendMode(isMip ? Enums.BlendModes.COMPOSITE : Enums.BlendModes.MAXIMUM_INTENSITY_BLEND);
      if (isMip) {
        viewport.resetSlabThickness?.();
      } else {
        viewport.setSlabThickness(slabThickness);
      }
      viewport.render();
    },

    /**
     * PET/CT fusion in one click: overlays the PET series that shares the
     * active CT's frame of reference. Pressing again removes the overlay.
     */
    leniewerToggleFusion: () => {
      const { viewportGridService, displaySetService } = servicesManager.services;
      const { viewportId } = activeViewport();
      const uids: string[] = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
      const inView = uids.map(uid => displaySetService.getDisplaySetByUID(uid)).filter(Boolean);

      const fusedPet = inView.find(ds => ds.Modality === 'PT');
      if (fusedPet && inView.length > 1) {
        commandsManager.runCommand('removeDisplaySetLayer', {
          viewportId,
          displaySetInstanceUID: fusedPet.displaySetInstanceUID,
        });
        return;
      }

      const base = inView[0];
      const { pet, refused } = fusionPartner(displaySetService, base);
      if (refused) {
        notify('Fusion', refused, 'warning');
        return;
      }
      if (!base || !pet) {
        notify('Fusion', 'No PET series on the same frame of reference as this view.');
        return;
      }
      const reason = volumeRefusal(servicesManager, viewportId);
      if (reason) {
        notify('Fusion', reason, 'warning');
        return;
      }
      commandsManager.runCommand('addDisplaySetAsLayer', {
        viewportId,
        displaySetInstanceUID: pet.displaySetInstanceUID,
      });
    },
  };
}
