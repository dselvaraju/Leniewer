import React from 'react';
import { installDropDegenerateMeasurements } from './rendering/dropDegenerateMeasurements';
import { installAnnotationStyle } from './rendering/annotationStyle';
import { installProbeValue } from './rendering/probeValue';
import { installReportLabels } from './rendering/reportLabels';
import { forgetSteps } from './rendering/firstTouch';
import { installSettledValues } from './rendering/settledValues';
import { guardPaneData, installReplacedPanes } from './rendering/replacedPanes';
import { SettingsWindow } from './settings/SettingsWindow';
import { cache, Enums as csEnums } from '@cornerstonejs/core';
import { id } from './id';
import { LocalImportPage } from './localImport/LocalImport';
import hpCurrentPrior from './hangingProtocols/hpCurrentPrior';
import hpMammo from './hangingProtocols/hpMammo';
import hpXray from './hangingProtocols/hpXray';
import hpMr from './hangingProtocols/hpMr';
import { registerLeniewerHpAttributes } from './hangingProtocols/attributes';
import { installMammoOrientation } from './hangingProtocols/mammoOrientation';
import { getPerfSnapshot, installPerfTelemetry, markStudyOpen } from './perf/perfTelemetry';
import { installVoiLutFunctionFix, wrapDicomwebLoaderForVoiLutFunction } from './rendering/voiLutFunctionFix';
import getLayoutTemplateModule from './layout/LeniewerLayout';
import { installLeniewerTheme, setLeniewerTheme } from './ui/theme';
import type { ThemeName } from './ui/tokens';
import { LoadingCount, LoadingScreen } from './ui/ScanLine';
import { installLeniewerAppShell } from './branding/appShell';
import LeniewerWorklist from './worklist/LeniewerWorklist';
import { getLeniewerViewingActions } from './toolbar/commands';
import { toggleCurrentPrior } from './layout/currentPrior';
import { installPaneState } from './overlays/paneState';
import { followKeptPanes } from './layout/keptPanes';
import { installScrollTogether } from './scroll/follower';
import DerivedSeriesBadge from './overlays/DerivedSeriesBadge';
import { installPetColours } from './overlays/petColours';
import { fusionPartner } from './toolbar/fusion';
import { PET_PRESETS } from './toolbar/presets';
import { markSeries } from './toolbar/markSeries';
import { CinePart } from './overlays/cine';
import ViewportPrompt, { LENIEWER_PROMPT_MESSAGES } from './overlays/ViewportPrompt';
import { keyImageStore } from './keyImages/keyImageStore';
import { getFindingActions } from './findings/commands';
import { getKeyImageActions } from './keyImages/commands';
import { KeyImagesPanel } from './keyImages/KeyImagesPanel';
import { ReportPanel } from './report/ReportPanel';
import { openExportDialog } from './export/ExportDialog';
import { getReportActions } from './report/commands';
import { reviewStore } from './report/reviewStore';
import { startReportImport } from './report/reportSync';
import { dropFindingPictures } from './findings/findingPictures';
import { startKeyImageImport } from './keyImages/keyImageSync';
import { installNotices } from './errors/notices';
import { guardedScreen } from './errors/ScreenBoundary';
import { StudyNotFoundPage } from './errors/StudyProblems';
import { trackStudyLoad } from './errors/studyLoad';
import { installStudyHanging } from './hangingProtocols/hangStudies';
import { engineParts, reportMissingParts } from './errors/engineParts';
import { guardCommands } from './nonImage/active';
import { installKeepPlace } from './nonImage/keepPlace';
import { isVolumeProtocol, keepGridTargets, volumeRefusal } from './toolbar/volumeTools';
import { getSopClassHandlerModule } from './nonImage/sopClassHandler';
import { installMeasurementReports, installUnknownImages, ownLines } from './nonImage/measurementReports';
import { getViewportModule } from './nonImage/NonImageViewport';
import { cancelSavingQuestion } from './saving/whoseStudy';
import { hideKeyObjectsFromDisplaySets, hideKeyObjectsFromStudySearch } from './keyImages/hideKeyObjects';

let stopKeyImageImport: (() => void) | undefined;
let stopReportImport: (() => void) | undefined;
let stopDropDegenerate: (() => void) | undefined;
let stopMammoOrientation: (() => void) | undefined;
let stopMarkingUneven: (() => void) | undefined;
let stopPetColours: (() => void) | undefined;
let stopSegRefresh: (() => void) | undefined;
let stopStudyHanging: (() => void) | undefined;
let stopPaneState: (() => void) | undefined;
let stopKeptPanes: (() => void) | undefined;
let stopScrollTogether: (() => void) | undefined;
let stopReports: (() => void) | undefined;

/**
 * Leniewer core extension.
 *
 * Everything Leniewer-specific lives in extensions like this one, so the pinned
 * OHIF submodule can be upgraded without merge conflicts.
 */
const leniewerCoreExtension = {
  id,

  preRegistration: ({ servicesManager, appConfig }: any = {}) => {
    installNotices(servicesManager.services.uiNotificationService);
    registerLeniewerHpAttributes(servicesManager.services.hangingProtocolService);
    installLeniewerTheme(appConfig?.leniewer?.theme);
    installLeniewerAppShell();
    installPerfTelemetry();
    installVoiLutFunctionFix();
    installReplacedPanes();
    installSettledValues();
    installProbeValue();
    installUnknownImages();
  },

  // After the engine has registered its loaders: honour VOI LUT Function
  // (SIGMOID mammograms) on DICOMweb images.
  onModeEnter: ({ servicesManager, extensionManager, commandsManager }) => {
    const { services } = servicesManager;
    const dataSource = extensionManager.getActiveDataSource?.()?.[0];
    reportMissingParts(engineParts({ commandsManager, services, dataSource, cache }));
    trackStudyLoad(dataSource);
    forgetSteps();
    keepGridTargets(services);
    guardPaneData(services);
    installKeepPlace(services.cornerstoneViewportService);
    // Before the study is arranged: a series with missing slices is never built into a volume.
    stopMarkingUneven?.();
    stopMarkingUneven = markSeries(services.displaySetService);
    stopReports?.();
    stopReports = installMeasurementReports({ services, extensionManager });
    stopStudyHanging?.();
    stopStudyHanging = installStudyHanging({ servicesManager });
    guardCommands({ servicesManager, commandsManager });
    wrapDicomwebLoaderForVoiLutFunction();
    installAnnotationStyle(extensionManager);
    installReportLabels();
    stopPaneState?.();
    stopPaneState = installPaneState({ servicesManager });
    stopKeptPanes?.();
    stopKeptPanes = followKeptPanes(servicesManager);
    stopScrollTogether?.();
    stopScrollTogether = installScrollTogether({ servicesManager });
    stopDropDegenerate?.();
    stopDropDegenerate = installDropDegenerateMeasurements({ servicesManager, extensionManager });
    // Key images saved to the archive (KOS) by any workstation: read into the
    // Key images panel, never shown as a series.
    hideKeyObjectsFromDisplaySets(servicesManager.services.displaySetService);
    hideKeyObjectsFromStudySearch(extensionManager.getActiveDataSource?.()?.[0]);
    stopKeyImageImport?.();
    stopKeyImageImport = startKeyImageImport({ servicesManager });
    // Reports saved to the archive (SR) by any workstation.
    stopReportImport?.();
    stopReportImport = startReportImport();
    // Mammograms hang chest wall to chest wall, mirrored where stored the other way.
    stopMammoOrientation?.();
    stopMammoOrientation = installMammoOrientation({ servicesManager });
    // PET over CT or MR: no colour where there is no uptake.
    stopPetColours?.();
    stopPetColours = installPetColours({ servicesManager });
    // Re-check the viewport corner chips when a segmentation appears or goes,
    // so the SEG chip stays on the image after Load.
    stopSegRefresh?.();
    {
      const { segmentationService, toolbarService, viewportGridService } = servicesManager.services;
      const E = segmentationService?.EVENTS ?? {};
      const refresh = () =>
        toolbarService.refreshToolbarState?.({ viewportId: viewportGridService.getActiveViewportId() });
      const subs = [E.SEGMENTATION_REPRESENTATION_MODIFIED, E.SEGMENTATION_REPRESENTATION_REMOVED, E.SEGMENTATION_ADDED]
        .filter(Boolean)
        .map(ev => segmentationService.subscribe(ev, refresh));
      stopSegRefresh = () => subs.forEach(sub => sub.unsubscribe());
    }
  },

  onModeExit: () => {
    // First: a question left open must not save a study whose measurements are gone.
    cancelSavingQuestion();
    reviewStore.close();
    dropFindingPictures();
    stopReports?.();
    stopReports = undefined;
    stopPaneState?.();
    stopPaneState = undefined;
    stopKeptPanes?.();
    stopKeptPanes = undefined;
    stopScrollTogether?.();
    stopScrollTogether = undefined;
    stopStudyHanging?.();
    stopStudyHanging = undefined;
    stopKeyImageImport?.();
    stopKeyImageImport = undefined;
    stopReportImport?.();
    stopReportImport = undefined;
    stopMammoOrientation?.();
    stopMammoOrientation = undefined;
    stopMarkingUneven?.();
    stopMarkingUneven = undefined;
    stopPetColours?.();
    stopPetColours = undefined;
    stopSegRefresh?.();
    stopSegRefresh = undefined;
  },

  getLayoutTemplateModule,

  // ECG, PDF, video and everything that cannot be shown (nonImage/).
  getSopClassHandlerModule,
  getViewportModule,

  getPanelModule: () => [
    {
      name: 'keyImages',
      iconName: 'leniewer-key-image',
      iconLabel: 'Key images',
      label: 'Key images',
      component: KeyImagesPanel,
    },
    {
      name: 'report',
      iconName: 'leniewer-report',
      iconLabel: 'Report',
      label: 'Report',
      component: ReportPanel,
    },
  ],

  /**
   * `worklist` replaces OHIF's study list with the Leniewer worklist at `/`.
   * Enable it from the app config: customizationService: ['@leniewer/extension-core.customizationModule.worklist']
   * together with showStudyList: false (which removes OHIF's own `/` route).
   */
  getCustomizationModule: () => [
    {
      // Applied everywhere, ahead of the engine's defaults: Leniewer's
      // scan-line loading states replace the engine's spinner on every screen.
      name: 'global',
      value: {
        'ui.loadingIndicatorProgress': LoadingScreen,
        'ui.loadingIndicatorTotalPercent': LoadingCount,
        // Viewport prompts (save findings, load overlays) in the Leniewer kit.
        'ui.notificationComponent': ViewportPrompt,
        // Cine controls stand beside the image, not on it (layout/CineBar).
        cinePlayer: CinePart,
        // The engine's PET entries ("W 0 L 5") paint a black and white step at SUV 5.
        'cornerstone.windowLevelPresets': { PT: { $set: PET_PRESETS } },
        // Reports from elsewhere: each draws its own lines only.
        onBeforeSRAddMeasurement: { $set: ownLines },
        // The engine refuses a dropped report while there are findings, as opening it would clear them. Here it does not.
        customOnDropHandler: { $set: async () => ({ handled: false }) },
        ...LENIEWER_PROMPT_MESSAGES,
      },
    },
    {
      name: 'worklist',
      value: {
        // Any path that asks for the stock preferences or about dialog gets Leniewer's.
        'ohif.userPreferencesModal': ({ hide }) => React.createElement(SettingsWindow, { hide, initialTab: 'general' }),
        'ohif.aboutModal': ({ hide }) => React.createElement(SettingsWindow, { hide, initialTab: 'about' }),
        'routes.customRoutes': {
          routes: {
            $push: [
              { path: '/', private: true, children: guardedScreen(LeniewerWorklist) },
              // Leniewer's own page for opening local files, ahead of the engine's stock /local.
              { path: '/local', children: guardedScreen(LocalImportPage) },
              // In place of the engine's plain page for a study the archive did not confirm.
              { path: '/notfoundstudy', children: StudyNotFoundPage },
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
    ...[hpMammo, hpXray, hpMr].map(protocol => ({ name: protocol.id, protocol })),
  ],

  getToolbarModule: ({ servicesManager }) => [
    { name: 'leniewer.derivedBadge', defaultComponent: DerivedSeriesBadge },
    {
      // Lit while the active viewport shows a flagged key image.
      name: 'evaluate.leniewer.keyImageActive',
      evaluate: ({ viewportId }) => {
        const vp = servicesManager.services.cornerstoneViewportService.getCornerstoneViewport(viewportId);
        return { disabled: false, isActive: keyImageStore.has(vp?.getCurrentImageId?.()) };
      },
    },
    {
      // Highlights MPR / 3D buttons while their hanging protocol is showing;
      // off, with the reason, for a series that cannot form a volume.
      name: 'evaluate.leniewer.protocolActive',
      evaluate: ({ button, viewportId }) => {
        const { hangingProtocolService } = servicesManager.services;
        const isActive = hangingProtocolService.getActiveProtocol?.()?.protocol?.id === button?.props?.protocolId;
        const reason =
          !isActive && isVolumeProtocol(hangingProtocolService, button?.props?.protocolId)
            ? volumeRefusal(servicesManager, viewportId)
            : undefined;
        return { disabled: !!reason, disabledText: reason, isActive };
      },
    },
    {
      // Derived-series chip: on a SEG/RT/SR series, and on any image that shows
      // a loaded segmentation (after Load the viewport shows the CT, not the SEG).
      name: 'evaluate.leniewer.derivedBadge',
      evaluate: ({ viewportId }) => {
        const { viewportGridService, displaySetService, segmentationService } = servicesManager.services;
        const uids: string[] = viewportGridService.getDisplaySetsUIDsForViewport(viewportId) ?? [];
        const derived = uids.some(u => ['SEG', 'RTSTRUCT', 'SR'].includes(displaySetService.getDisplaySetByUID(u)?.Modality));
        let shown = false;
        try {
          shown = (segmentationService.getSegmentationRepresentations?.(viewportId) ?? []).some(r => r?.type !== 'Surface');
        } catch {
          shown = false;
        }
        return { disabled: !derived && !shown };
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
        const refused = uids.length === 1 ? fusionPartner(displaySetService, displaySetService.getDisplaySetByUID(uids[0])).refused : undefined;
        const reason = !hasPet
          ? 'Fusion needs a PET series in this study'
          : (refused ?? volumeRefusal(servicesManager, viewportId));
        return {
          disabled: !!reason,
          disabledText: reason,
          isActive: uids.length > 1 && modalities.includes('PT'),
        };
      },
    },
  ],

  getCommandsModule: ({ servicesManager, commandsManager, extensionManager }) => {
    const viewing = {
      ...getLeniewerViewingActions({ servicesManager, commandsManager }),
      ...getFindingActions({ servicesManager, commandsManager }),
      ...getKeyImageActions({ servicesManager, commandsManager, extensionManager }),
      ...getReportActions({ servicesManager }),
    };
    const actions = {
      leniewerCurrentPrior: () => toggleCurrentPrior({ servicesManager, extensionManager }),
      leniewerMarkStudyOpen: () => markStudyOpen(),
      leniewerGetPerfSnapshot: () => getPerfSnapshot(),
      leniewerOpenExport: () => openExportDialog({ servicesManager, extensionManager }),
      /** The look: 'tide' or 'studio'. */
      leniewerSetTheme: ({ theme }: { theme: ThemeName }) => setLeniewerTheme(theme),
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
