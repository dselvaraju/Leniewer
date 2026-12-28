/** The groups of the dock, in order, and what the menu of each holds. */
export type DockGroup = {
  id: string;
  label: string;
  icon: string;
  /** A press takes up the tool last used here; at first this one. */
  first?: string;
  tools: string[];
  /** The group is one button and has no menu. */
  direct?: boolean;
};

export const DOCK_GROUPS: DockGroup[] = [
  { id: 'window', label: 'Window', icon: 'g-window', first: 'WindowLevel', tools: ['WindowLevel', 'invert'] },
  { id: 'measure', label: 'Measure', icon: 'g-measure', first: 'Length', tools: ['Length', 'Bidirectional', 'Angle', 'CobbAngle'] },
  {
    id: 'region',
    label: 'Region',
    icon: 'g-region',
    first: 'EllipticalROI',
    tools: ['EllipticalROI', 'RectangleROI', 'CircleROI', 'PlanarFreehandROI', 'Probe'],
  },
  { id: 'mark', label: 'Mark', icon: 'g-mark', first: 'ArrowAnnotate', tools: ['ArrowAnnotate', 'CalibrationLine'] },
  { id: 'key', label: 'Key image', icon: 'star', tools: ['leniewer.keyImage'], direct: true },
  { id: 'planes', label: 'Planes', icon: 'g-planes', tools: ['leniewer.mpr', 'leniewer.mip', 'Crosshairs', 'ReferenceLines', 'leniewer.fusion'] },
  { id: '3d', label: '3D', icon: 'g-3d', tools: ['leniewer.3d'], direct: true },
  { id: 'compare', label: 'Compare', icon: 'g-compare', tools: ['ImageSliceSync'] },
  {
    id: 'more',
    label: 'More',
    icon: 'more',
    tools: [
      'Zoom',
      'Pan',
      'StackScroll',
      'Magnify',
      'Reset',
      'leniewer.fit',
      'rotate-right',
      'leniewer.rotateLeft',
      'flipHorizontal',
      'leniewer.flipDown',
      'leniewer.undo',
      'leniewer.redo',
      'Cine',
      'ImageOverlayViewer',
      'leniewer.cornerText',
      'TagBrowser',
      'leniewer.export',
    ],
  },
];

/** The section that holds every tool of the dock; the engine works out which are on or off. */
export const DOCK_SECTION = 'leniewer.dock';

const actionButton = (id: string, icon: string, label: string, tooltip: string, commands: string, extra = {}) => ({
  id,
  uiType: 'ohif.toolButton',
  props: { icon, label, tooltip, commands, ...extra },
});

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
  actionButton('leniewer.fit', 'fit', 'Fit', 'Fit the image to the pane', 'fitViewportToWindow'),
  actionButton('leniewer.rotateLeft', 'rotate-left', 'Rotate left', 'Turn the image to the left', 'rotateViewportCCW'),
  actionButton('leniewer.flipDown', 'flip-down', 'Flip down', 'Flip the image top to bottom, vertical flip', 'flipViewportVertical'),
  actionButton('leniewer.undo', 'undo', 'Undo', 'Undo the last change', 'undo'),
  actionButton('leniewer.redo', 'redo', 'Redo', 'Do the change again', 'redo'),
  actionButton('leniewer.cornerText', 'text', 'Hide corner text', 'Show or hide the corner text on images', 'leniewerToggleCornerText'),
];

export const leniewerToolbarSections = {
  // OHIF's own primary section stays empty; the dock draws the groups.
  primary: [],
  // Engine viewport corners: Leniewer's dock, right-click menu and overlays
  // cover orientation, W/L, data overlays and tracking. SEG/RT/SR series get
  // Leniewer's own corner chip (overlays/DerivedSeriesBadge).
  'viewportActionMenu.topLeft': [],
  'viewportActionMenu.topRight': ['leniewer.fusionControl', 'leniewer.derivedBadge'],
  'viewportActionMenu.bottomLeft': [],
  [DOCK_SECTION]: DOCK_GROUPS.flatMap(g => g.tools),
};
