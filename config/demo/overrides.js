/**
 * Hosted demo overrides, appended to config/leniewer.js by scripts/build-demo.sh.
 * The demo is a static site (GitHub Pages) reading a static DICOMweb export of
 * the synthetic fixtures plus the public, de-identified sample studies in
 * samples/manifest.json (TCIA, CC BY). No PACS, no uploads, no identifiable
 * patient data. Visitors can also open their own files locally in the browser.
 */
(function () {
  var base = (window.LENIEWER_DEMO_BASE || '/').replace(/\/$/, '');
  window.config.routerBasename = base || '/';
  window.config.leniewer = Object.assign({}, window.config.leniewer, {
    demo: true,
    // Keep the regulatory notice, and say plainly what data the demo holds.
    regulatoryLabel: 'Not cleared for diagnostic use · Demo: synthetic and public de-identified data',
    worklistDefaultRange: 'all',
  });
  window.config.defaultDataSourceName = 'demo';
  window.config.dataSources = [
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
      sourceName: 'demo',
      configuration: {
        friendlyName: 'Demo studies (synthetic and public de-identified)',
        name: 'demo',
        wadoUriRoot: base + '/dicom-web',
        qidoRoot: base + '/dicom-web',
        wadoRoot: base + '/dicom-web',
        staticWado: true,
        singlepart: 'bulkdata,video,pdf,image',
        qidoSupportsIncludeField: false,
        supportsReject: false,
        supportsFuzzyMatching: true,
        supportsWildcard: true,
        imageRendering: 'wadors',
        thumbnailRendering: 'wadors',
        enableStudyLazyLoad: true,
        dicomUploadEnabled: false,
        // A static host returns each frame as one raw octet-stream body, and
        // drawing it while it is still streaming leaves large uncompressed
        // X-ray images blank or white. Orthanc's multipart frames do not need this.
        stackRetrieveOptions: { retrieveOptions: { single: { streaming: false } } },
        omitQuotationForMultipartRequest: true,
      },
    },
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomlocal',
      sourceName: 'dicomlocal',
      configuration: { friendlyName: 'Local files', name: 'dicomlocal' },
    },
  ];
})();
