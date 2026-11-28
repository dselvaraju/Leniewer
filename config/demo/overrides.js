/**
 * Hosted demo overrides, appended to config/leniewer.js by scripts/build-demo.sh.
 * The demo is a static site (GitHub Pages) reading a static DICOMweb export of
 * the synthetic fixtures. No PACS, no uploads, no real patient data.
 */
(function () {
  var base = (window.LENIEWER_DEMO_BASE || '/').replace(/\/$/, '');
  window.config.routerBasename = base || '/';
  window.config.leniewer = Object.assign({}, window.config.leniewer, {
    demo: true,
    // Keep the regulatory notice, and say plainly that this is synthetic data.
    regulatoryLabel: 'Not cleared for diagnostic use · Demo with synthetic data only',
    worklistDefaultRange: 'all',
  });
  window.config.defaultDataSourceName = 'demo';
  window.config.dataSources = [
    {
      namespace: '@ohif/extension-default.dataSourcesModule.dicomweb',
      sourceName: 'demo',
      configuration: {
        friendlyName: 'Synthetic demo studies',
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
        omitQuotationForMultipartRequest: true,
      },
    },
  ];
})();
