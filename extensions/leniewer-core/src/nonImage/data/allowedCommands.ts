/**
 * What may still run while an ECG, PDF, video or message is active. Everything
 * else does nothing, so a command that is new or renamed in the engine is
 * blocked until someone adds it here.
 */
const ALLOWED = new Set([
  // Layout, and moving between panes, series and findings.
  'setViewportGridLayout',
  'toggleOneUp',
  'incrementActiveViewport',
  'decrementActiveViewport',
  'updateViewportDisplaySet',
  'setDisplaySetsForViewports',
  'jumpToMeasurement',
  'jumpToMeasurementViewport',
  'leniewerShowKeyImage',
  // Windows and menus, and saving what is already there.
  'closeContextMenu',
  'leniewerCloseViewportMenu',
  'leniewerViewportRightClick',
  'openDICOMTagViewer',
  'leniewerOpenExport',
  'leniewerSetTheme',
  'leniewerToggleCornerText',
  'leniewerToggleStrip',
  'leniewerToggleCard',
  'leniewerToggleFocus',
  'leniewerSaveKeyImages',
  'leniewerSaveReport',
  'leniewerPrintReport',
  // The viewer's own bookkeeping. No key or button is bound to these; stopping
  // them half way would lose undo steps or leave an overlay partly loaded.
  'leniewerMarkStudyOpen',
  'leniewerGetPerfSnapshot',
  'attachProtocolViewportDataListener',
  'updateStoredPositionPresentation',
  'updateStoredSegmentationPresentation',
  'loadSegmentationDisplaySetsForViewport',
  'hydrateStructuredReport',
  'startRecordingForAnnotationGroup',
  'endRecordingForAnnotationGroup',
  'triggerCreateAnnotationMemo',
  'restoreTrackedSeries',
  'clearTrackedSeries',
  'initializeSegmentLabelTool',
  'getNearbyToolData',
  'getNearbyAnnotation',
  'createStoreFunction',
  'resetCrosshairs',
]);

export const commandApplies = (name: string, nonImage: boolean) => !nonImage || ALLOWED.has(name);
