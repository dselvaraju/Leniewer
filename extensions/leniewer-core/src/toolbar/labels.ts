/** Short, radiology-standard names for the ribbon (OHIF's are long or generic). */
export const SHORT_LABELS: Record<string, string> = {
  WindowLevel: 'W/L',
  StackScroll: 'Scroll',
  'rotate-right': 'Rotate',
  flipHorizontal: 'Flip',
  invert: 'Invert',
  EllipticalROI: 'Ellipse',
  RectangleROI: 'Rectangle',
  CircleROI: 'Circle',
  PlanarFreehandROI: 'Freehand',
  Bidirectional: 'Long/short',
  CobbAngle: 'Cobb',
  ArrowAnnotate: 'Arrow',
  CalibrationLine: 'Calibrate',
  TagBrowser: 'DICOM tags',
  ImageSliceSync: 'Sync',
  ReferenceLines: 'Ref lines',
  ImageOverlayViewer: 'Overlays',
  Crosshairs: 'Crosshair',
  TrackballRotate: 'Rotate 3D',
};

/** Keyboard shortcuts shown in tooltips (OHIF default hotkeys). */
export const SHORTCUTS: Record<string, string> = {
  Zoom: 'Z',
  'rotate-right': 'R',
  flipHorizontal: 'H',
  invert: 'I',
  Cine: 'C',
  Reset: 'Space',
  'leniewer.keyImage': 'K',
};
