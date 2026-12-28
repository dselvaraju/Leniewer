/** Leniewer development config: local Orthanc via the dev-server proxy at /pacs. */
/** @type {AppTypes.Config} */
window.config = {
  name: 'Leniewer',
  routerBasename: null,
  // OHIF's study list is replaced by the Leniewer worklist (customization below).
  showStudyList: false,
  customizationService: ['@leniewer/extension-core.customizationModule.worklist'],
  // Leniewer shows its regulatory status in the reading status bar instead of
  // OHIF's investigational-use pop-up.
  investigationalUseDialog: { option: 'never' },
  // Measurements are tracked on the first series measured, without the engine's
  // "Track measurements for this series?" viewport prompt; they all appear in
  // the inspector's Findings.
  measurementTrackingMode: 'simplified',
  leniewer: {
    regulatoryLabel: 'Not cleared for diagnostic use',
    worklist: true,
    // 'today' | '3d' | '7d' | '30d' | 'all'. Production sites usually want 'today'.
    worklistDefaultRange: 'all',
    // Darkroom room theme for workstations that haven't picked one:
    // 'reading' (dim reading room), 'clinic' (brighter rooms) or 'daylight'.
    theme: 'reading',
  },
  whiteLabeling: {
    // Leniewer mark (frame, L, scan line) and name; used by any engine screen
    // that still shows a logo.
    createLogoComponentFn: function (React) {
      const h = React.createElement;
      return h(
        'div',
        { className: 'flex items-center gap-2 select-none text-foreground', 'aria-label': 'Leniewer' },
        h(
          'svg',
          { width: 22, height: 22, viewBox: '0 0 22 22', 'aria-hidden': true },
          h('rect', { x: 1.5, y: 1.5, width: 19, height: 19, rx: 5, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }),
          h('path', { d: 'M7 6v10h8', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 }),
          h('path', { d: 'M4 11h14', stroke: 'var(--lw-iris)', strokeWidth: 1.5 })
        ),
        h('span', { className: 'text-[15px] font-semibold' }, 'Leniewer')
      );
    },
  },
  extensions: [],
  modes: [],
  // A failed image is explained in its own viewport; without a handler here the engine throws.
  httpErrorHandler: () => {},
  // Never offer the engine's technical details dialog.
  showErrorDetails: 'dev',
  showWarningMessageForCrossOrigin: true,
  showCPUFallbackMessage: false,
  showLoadingIndicator: true,
  strictZSpacingForVolumeViewport: true,
  // Prefetch neighbouring series so priors are ready when the hanging protocol needs them
  studyPrefetcher: {
    enabled: true,
    displaySetsCount: 2,
    maxNumPrefetchRequests: 10,
    order: 'closest',
  },
  maxNumberOfWebWorkers: 4,
  defaultDataSourceName: 'orthanc',
  dataSources: [
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
      sourceName: 'orthanc',
      configuration: {
        friendlyName: 'Local Orthanc',
        name: 'Orthanc',
        wadoUriRoot: '/pacs/wado',
        qidoRoot: '/pacs/dicom-web',
        wadoRoot: '/pacs/dicom-web',
        qidoSupportsIncludeField: false,
        imageRendering: 'wadors',
        thumbnailRendering: 'wadors',
        dicomUploadEnabled: true,
        omitQuotationForMultipartRequest: true,
      },
    },
    // Files the user opens from their own computer ("Open local files", drag and
    // drop, /local). Read in the browser only; never uploaded.
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomlocal',
      sourceName: 'dicomlocal',
      configuration: { friendlyName: 'Local files', name: 'dicomlocal' },
    },
  ],
};
