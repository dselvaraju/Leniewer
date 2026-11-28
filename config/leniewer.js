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
  leniewer: {
    regulatoryLabel: 'Not cleared for diagnostic use',
    worklist: true,
    // 'today' | '3d' | '7d' | '30d' | 'all'. Production sites usually want 'today'.
    worklistDefaultRange: 'all',
  },
  whiteLabeling: {
    createLogoComponentFn: function (React) {
      const h = React.createElement;
      return h(
        'div',
        { className: 'flex items-center gap-2 select-none', 'aria-label': 'Leniewer' },
        h(
          'svg',
          { width: 22, height: 22, viewBox: '0 0 24 24', 'aria-hidden': true },
          h('rect', { x: 3, y: 3, width: 14, height: 14, rx: 2, fill: 'none', stroke: 'hsl(var(--primary))', strokeWidth: 1.6 }),
          h('rect', { x: 7, y: 7, width: 14, height: 14, rx: 2, fill: 'hsl(var(--primary) / 0.18)', stroke: 'hsl(var(--primary))', strokeWidth: 1.6 })
        ),
        h('span', { className: 'text-foreground text-[15px] font-semibold tracking-[0.08em]' }, 'LENIEWER')
      );
    },
  },
  extensions: [],
  modes: [],
  showWarningMessageForCrossOrigin: true,
  showCPUFallbackMessage: true,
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
        // Draw each image once its frame has fully arrived. Streaming partial
        // frames breaks uncompressed X-ray, mammography and ultrasound images
        // larger than one network chunk (blank or white viewport).
        stackRetrieveOptions: { retrieveOptions: { single: { streaming: false } } },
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
