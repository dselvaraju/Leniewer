/**
 * Leniewer toolbar: extra buttons plus a grouped layout over OHIF's tool
 * definitions. Groups render as labelled ribbons in the ToolPalette.
 */
export const LENIEWER_GROUPS = [
  { id: 'leniewer.navigate', label: 'Navigate' },
  { id: 'leniewer.image', label: 'Image' },
  { id: 'leniewer.measure', label: 'Measure' },
  { id: 'leniewer.annotate', label: 'Annotate' },
  { id: 'leniewer.views', label: 'Views' },
  { id: 'leniewer.compare', label: 'Compare' },
] as const;

const protocolButton = (id: string, protocolId: string, icon: string, label: string, tooltip: string) => ({
  id,
  uiType: 'ohif.toolButton',
  props: {
    icon,
    label,
    tooltip,
    protocolId,
    commands: { commandName: 'toggleHangingProtocol', commandOptions: { protocolId } },
    evaluate: 'evaluate.leniewer.protocolActive',
  },
});

export const leniewerToolbarButtons = [
  {
    // Fused views: overlay blend and colour map.
    id: 'leniewer.fusionControl',
    uiType: 'leniewer.fusionControl',
    props: { label: 'Fusion' },
  },
  {
    // SEG / RT / SR corner chip: load, then step through segments or findings.
    id: 'leniewer.derivedBadge',
    uiType: 'leniewer.derivedBadge',
    props: { label: 'Derived series', evaluate: { name: 'evaluate.leniewer.derivedBadge', hideWhenDisabled: true } },
  },
  {
    id: 'leniewer.wlPresets',
    uiType: 'leniewer.wlPresets',
    props: { icon: 'tool-window-level', label: 'Presets', tooltip: 'Window/level presets (keys 1–4)' },
  },
  protocolButton('leniewer.mpr', 'mpr', 'layout-advanced-mpr', 'MPR', 'Axial, sagittal and coronal reformats'),
  protocolButton('leniewer.3d', 'main3D', 'layout-advanced-3d-main', '3D', 'Volume rendering with MPR'),
  {
    id: 'leniewer.mip',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'CT-MIP',
      label: 'MIP',
      tooltip: 'Maximum intensity projection, 20 mm slab (MPR views)',
      commands: { commandName: 'leniewerToggleMip', commandOptions: { slabThickness: 20 } },
      evaluate: 'evaluate.leniewer.mipActive',
    },
  },
  {
    id: 'leniewer.fusion',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-fusion-color',
      label: 'Fusion',
      tooltip: 'Overlay PET on CT (same frame of reference); press again to remove',
      commands: 'leniewerToggleFusion',
      evaluate: 'evaluate.leniewer.fusionActive',
    },
  },
  {
    id: 'leniewer.keyImage',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'leniewer-key-image',
      label: 'Key image',
      tooltip: 'Flag the current image as a key image',
      commands: 'leniewerToggleKeyImage',
      evaluate: 'evaluate.leniewer.keyImageActive',
    },
  },
  {
    // Replaces the engine's capture dialog: image on screen, or DICOM files (de-identified).
    id: 'leniewer.export',
    uiType: 'ohif.toolButton',
    props: {
      icon: 'tool-capture',
      label: 'Export',
      tooltip: 'Export the image, or the series or study as DICOM files',
      commands: 'leniewerOpenExport',
    },
  },
];

export const leniewerToolbarSections = {
  // OHIF's own primary section stays empty; the palette renders the groups.
  primary: [],
  // Engine viewport corners: Leniewer's ribbon, right-click menu and overlays
  // cover orientation, W/L, data overlays and tracking. SEG/RT/SR series get
  // Leniewer's own corner chip (overlays/DerivedSeriesBadge).
  'viewportActionMenu.topLeft': [],
  'viewportActionMenu.topRight': ['leniewer.fusionControl', 'leniewer.derivedBadge'],
  'viewportActionMenu.bottomLeft': [],
  'leniewer.navigate': ['WindowLevel', 'leniewer.wlPresets', 'Zoom', 'Pan', 'StackScroll', 'Magnify', 'Reset'],
  // 3D rotate is the default left-click tool inside 3D views, so it needs no button.
  'leniewer.image': ['invert', 'rotate-right', 'flipHorizontal', 'Cine', 'leniewer.export'],
  'leniewer.measure': [
    'Length',
    'Bidirectional',
    'Angle',
    'CobbAngle',
    'EllipticalROI',
    'RectangleROI',
    'CircleROI',
    'PlanarFreehandROI',
    'Probe',
  ],
  'leniewer.annotate': ['ArrowAnnotate', 'leniewer.keyImage', 'CalibrationLine', 'TagBrowser'],
  'leniewer.views': ['Layout', 'leniewer.mpr', 'leniewer.3d', 'leniewer.mip', 'leniewer.fusion', 'Crosshairs'],
  'leniewer.compare': ['ImageSliceSync', 'ReferenceLines', 'ImageOverlayViewer'],
};
