import React from 'react';
import { SettingsWindow } from './settings/SettingsWindow';
import { Enums as csEnums } from '@cornerstonejs/core';
import { id } from './id';
import { LocalImportPage } from './localImport/LocalImport';
import hpCurrentPrior from './hangingProtocols/hpCurrentPrior';
import { getPerfSnapshot, installPerfTelemetry, markStudyOpen } from './perf/perfTelemetry';
import { installVoiLutFunctionFix, wrapDicomwebLoaderForVoiLutFunction } from './rendering/voiLutFunctionFix';
import getLayoutTemplateModule from './layout/LeniewerLayout';
import { installLeniewerTheme } from './theme/leniewerTheme';
import LeniewerWorklist from './worklist/LeniewerWorklist';
import { getLeniewerViewingActions } from './toolbar/commands';
import WindowLevelPresets from './toolbar/WindowLevelPresets';

/**
 * Leniewer core extension.
 *
 * Everything Leniewer-specific lives in extensions like this one, so the pinned
 * OHIF submodule can be upgraded without merge conflicts.
 */
const leniewerCoreExtension = {
  id,

  preRegistration: () => {
    installLeniewerTheme();
    installPerfTelemetry();
    installVoiLutFunctionFix();
  },

  // After the engine has registered its loaders: honour VOI LUT Function
  // (SIGMOID mammograms) on DICOMweb images.
  onModeEnter: () => {
    wrapDicomwebLoaderForVoiLutFunction();
  },

  getLayoutTemplateModule,

  /**
   * `worklist` replaces OHIF's study list with the Leniewer worklist at `/`.
   * Enable it from the app config: customizationService: ['@leniewer/extension-core.customizationModule.worklist']
   * together with showStudyList: false (which removes OHIF's own `/` route).
   */
  getCustomizationModule: () => [
    {
      name: 'worklist',
      value: {
        // Any path that asks for the stock preferences or about dialog gets Leniewer's.
        'ohif.userPreferencesModal': ({ hide }) => React.createElement(SettingsWindow, { hide, initialTab: 'general' }),
        'ohif.aboutModal': ({ hide }) => React.createElement(SettingsWindow, { hide, initialTab: 'about' }),
        'routes.customRoutes': {
          routes: {
            $push: [
              { path: '/', private: true, children: LeniewerWorklist },
              // Leniewer's own page for opening local files, ahead of the engine's stock /local.
              { path: '/local', children: LocalImportPage },
            ],
          },
        },
      },
    },
  ],

  getHangingProtocolModule: () => [
    {
      name: hpCurrentPrior.id,
      protocol: hpCurrentPrior,
    },
  ],

  getToolbarModule: ({ servicesManager }) => [
    { name: 'leniewer.wlPresets', defaultComponent: WindowLevelPresets },
    {
      // Highlights MPR / 3D buttons while their hanging protocol is showing.
      name: 'evaluate.leniewer.protocolActive',
      evaluate: ({ button }) => {
        const active = servicesManager.services.hangingProtocolService.getActiveProtocol?.();
        return { disabled: false, isActive: active?.protocol?.id === button?.props?.protocolId };
      },
    },
    {
      name: 'evaluate.leniewer.mipActive',
      evaluate: ({ viewportId }) => {
        const vp = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(viewportId);
        const isVolume = typeof vp?.getBlendMode === 'function';
        return {
          disabled: !isVolume,
          disabledText: 'MIP works on MPR views: press MPR first',
          isActive: isVolume && vp.getBlendMode() === csEnums.BlendModes.MAXIMUM_INTENSITY_BLEND,
        };
      },
    },
    {
      name: 'evaluate.leniewer.fusionActive',
      evaluate: ({ viewportId }) => {
        const { viewportGridService, displaySetService } = servicesManager.services;
        const uids = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
        const modalities = uids.map(uid => displaySetService.getDisplaySetByUID(uid)?.Modality);
        const hasPet = displaySetService.getActiveDisplaySets().some(ds => ds.Modality === 'PT');
        return {
          disabled: !hasPet,
          disabledText: 'Fusion needs a PET series in this study',
          isActive: uids.length > 1 && modalities.includes('PT'),
        };
      },
    },
  ],

  getCommandsModule: ({ servicesManager, commandsManager }) => {
    const viewing = getLeniewerViewingActions({ servicesManager, commandsManager });
    const actions = {
      leniewerMarkStudyOpen: () => markStudyOpen(),
      leniewerGetPerfSnapshot: () => getPerfSnapshot(),
      ...viewing,
    };
    return {
      actions,
      definitions: Object.fromEntries(
        Object.entries(actions).map(([name, fn]) => [name, { commandFn: fn }])
      ),
      defaultContext: 'DEFAULT',
    };
  },
};

export default leniewerCoreExtension;
export { hpCurrentPrior, getPerfSnapshot, markStudyOpen };
