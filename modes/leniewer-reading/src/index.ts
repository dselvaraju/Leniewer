import { leniewerOverlayCustomizations } from '@leniewer/extension-core/src/overlays/cornerOverlays';
import {
  CANNOT_SHOW_HANDLER,
  NON_IMAGE_HANDLER,
  NON_IMAGE_VIEWPORT,
} from '@leniewer/extension-core/src/nonImage/sopClassHandler';
import { HotkeysManager } from '@ohif/core';
import { styleCrosshair } from '@leniewer/extension-core/src/overlays/planes';
import { leniewerHotkeys } from '@leniewer/extension-core/src/toolbar/keys';
import { id } from './id';
import longitudinalMode, {
  extensionDependencies as longitudinalDependencies,
  longitudinalInstance,
  longitudinalRoute,
  modeInstance as longitudinalModeInstance,
} from '@ohif/mode-longitudinal';

import {
  leniewerToolbarButtons,
  leniewerToolbarSections,
} from '@leniewer/extension-core/src/toolbar/toolbarButtons';

const LENIEWER_CORE = '@leniewer/extension-core';

export const extensionDependencies = {
  ...longitudinalDependencies,
  [LENIEWER_CORE]: '^0.1.0',
};

export const readingLayout = {
  ...longitudinalInstance,
  id: `${LENIEWER_CORE}.layoutTemplateModule.leniewerLayout`,
  props: {
    ...longitudinalInstance.props,
    viewports: [
      { namespace: NON_IMAGE_VIEWPORT, displaySetsToDisplay: [NON_IMAGE_HANDLER, CANNOT_SHOW_HANDLER] },
      ...longitudinalInstance.props.viewports,
    ],
    rightPanels: [
      ...longitudinalInstance.props.rightPanels,
      `${LENIEWER_CORE}.panelModule.keyImages`,
      `${LENIEWER_CORE}.panelModule.report`,
    ],
    leftPanelClosed: false,
    rightPanelClosed: true,
  },
};

export const readingRoute = {
  ...longitudinalRoute,
  path: 'reading',
  layoutInstance: readingLayout,
};

function onModeEnter(this: any, args: withAppTypes) {
  // Start the clock before the base mode sets up tool groups and viewports, so
  // firstImageMs covers everything the radiologist waits for.
  args.commandsManager.runCommand('leniewerMarkStudyOpen');
  longitudinalModeInstance.onModeEnter.call(this, args);
  styleCrosshair(args.servicesManager.services);
  // Mode scope (reset on every mode enter): corner text, Leniewer's keys
  // and the right-click tool menu.
  args.servicesManager.services.customizationService.setCustomizations({
    ...leniewerOverlayCustomizations,
    'ohif.hotkeyBindings': {
      $push: leniewerHotkeys(def => HotkeysManager.prototype.generateHash(def)),
    },
    // Right-click opens the Leniewer tool menu (annotation menu on annotations);
    // left-click anywhere closes it.
    cornerstoneViewportClickCommands: {
      button1: { $set: ['closeContextMenu', 'leniewerCloseViewportMenu'] },
      // requireNearbyToolData only makes OHIF look up annotations under the
      // pointer; the command handles both cases (annotation menu or tool menu).
      button3: {
        $set: [{ commandName: 'leniewerViewportRightClick', commandOptions: { requireNearbyToolData: true } }],
      },
    },
  });
}

export const modeInstance = {
  ...longitudinalModeInstance,
  id,
  routeName: 'reading',
  displayName: 'Reading',
  extensions: extensionDependencies,
  routes: [readingRoute],
  // Leniewer's own handler takes ECG, PDF and video, ahead of the image handlers.
  sopClassHandlers: [
    NON_IMAGE_HANDLER,
    ...longitudinalModeInstance.sopClassHandlers.filter(h => !/\.(dicom-video|dicom-pdf|DicomEcgSopClassHandler)$/.test(h)),
  ],
  // Leniewer's protocols, best match wins: modality-specific layouts
  // (mammography, radiographs, MR) outrank current vs prior; the engine's
  // default single viewport is the fallback.
  hangingProtocol: [
    '@leniewer/hp-mammo',
    '@leniewer/hp-xray',
    '@leniewer/hp-mr',
    '@leniewer/hp-current-prior',
    'default',
  ],
  onModeEnter,
  // OHIF's tool definitions plus Leniewer's, laid out as labelled groups.
  toolbarButtons: [
    { $reference: 'cornerstone.toolbarButtons' },
    { $reference: 'leniewer.toolbarButtons' },
  ],
  toolbarSections: [
    { $reference: 'cornerstone.toolbarSections' },
    { $reference: 'leniewer.toolbarSections' },
  ],
};

const mode = {
  ...longitudinalMode,
  id,
  modeInstance,
  extensionDependencies,
  customizations: {
    ...(longitudinalMode as any).customizations,
    'leniewer.toolbarButtons': leniewerToolbarButtons,
    'leniewer.toolbarSections': leniewerToolbarSections,
  },
};

export default mode;
