/** Short, radiology-standard names for the tools (the engine's are long or generic). */
export const SHORT_LABELS: Record<string, string> = {
  WindowLevel: 'W/L',
  StackScroll: 'Scroll',
  'rotate-right': 'Rotate',
  flipHorizontal: 'Flip',
  invert: 'Invert',
  Magnify: 'Magnify',
  Reset: 'Reset',
  EllipticalROI: 'Ellipse',
  RectangleROI: 'Rectangle',
  CircleROI: 'Circle',
  PlanarFreehandROI: 'Freehand',
  Bidirectional: 'Long/short',
  CobbAngle: 'Cobb',
  ArrowAnnotate: 'Arrow',
  CalibrationLine: 'Calibrate',
  TagBrowser: 'DICOM tags',
  ReferenceLines: 'Ref lines',
  ImageOverlayViewer: 'Overlays',
  Crosshairs: 'Crosshair',
  TrackballRotate: 'Rotate 3D',
};

/** The command whose key a tool shows. */
const KEYED: Record<string, { commandName: string; toolName?: string }> = {
  Zoom: { commandName: 'setToolActive', toolName: 'Zoom' },
  'rotate-right': { commandName: 'rotateViewportCW' },
  'leniewer.rotateLeft': { commandName: 'rotateViewportCCW' },
  flipHorizontal: { commandName: 'flipViewportHorizontal' },
  'leniewer.flipDown': { commandName: 'flipViewportVertical' },
  invert: { commandName: 'invertViewport' },
  Cine: { commandName: 'toggleCine' },
  Reset: { commandName: 'resetViewport' },
  'leniewer.fit': { commandName: 'fitViewportToWindow' },
  'leniewer.undo': { commandName: 'undo' },
  'leniewer.redo': { commandName: 'redo' },
  'leniewer.keyImage': { commandName: 'leniewerToggleKeyImage' },
  'leniewer.cornerText': { commandName: 'leniewerToggleCornerText' },
  'leniewer.strip': { commandName: 'leniewerToggleStrip' },
  'leniewer.card': { commandName: 'leniewerToggleCard' },
  'leniewer.focus': { commandName: 'leniewerToggleFocus' },
  'leniewer.scrollTogether': { commandName: 'leniewerScrollTogether' },
  'leniewer.matchSlices': { commandName: 'leniewerMatchSlices' },
  'leniewer.scrollAlone': { commandName: 'leniewerScrollAlone' },
  'leniewer.review': { commandName: 'leniewerReviewReport' },
  nextStage: { commandName: 'nextStage' },
  previousStage: { commandName: 'previousStage' },
};

/** The key bound now, so a key the reader changed is shown as changed. */
export function keyOf(hotkeysManager: any, id: string): string {
  const k = KEYED[id];
  if (!k) return '';
  const def: any = Object.values(hotkeysManager?.hotkeyDefinitions ?? {}).find(
    (d: any) => d.commandName === k.commandName && (!k.toolName || d.commandOptions?.toolName === k.toolName)
  );
  return formatKeys(def?.keys);
}

/** The key of the nth window preset: only the first few have one. */
export const presetKeyOf = (hotkeysManager: any, index: number): string =>
  formatKeys((Object.values(hotkeysManager?.hotkeyDefinitions ?? {}) as any[]).find(d => d.commandName === 'setWindowLevelPreset' && d.commandOptions?.presetIndex === index)?.keys);

/** The note in a pane without corner text names the key that brings it back (paneCss). */
export function noteCornerKey(hotkeysManager: any) {
  const key = keyOf(hotkeysManager, 'leniewer.cornerText');
  document.body.style.setProperty('--lw-corner-key', key ? `" (${key.replace(/["\\]/g, '\\$&')})"` : '""');
}

const GLYPHS: Record<string, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  pageup: 'PgUp',
  pagedown: 'PgDn',
  backspace: '⌫',
  enter: 'Enter',
  esc: 'Esc',
  space: 'Space',
  home: 'Home',
  end: 'End',
  ctrl: 'Ctrl',
  shift: 'Shift',
  alt: 'Alt',
  meta: '⌘',
};

/** 'ctrl+y' → 'Ctrl+Y', 'pagedown' → 'PgDn', 'down' → '↓'. */
export function formatKeys(keys?: string | string[]) {
  const s = Array.isArray(keys) ? keys.join('+') : keys ?? '';
  if (!s) return '';
  // '+' is itself a key ('+', 'shift++'): split only on separators between keys.
  const parts = s === '+' ? ['+'] : s.endsWith('++') ? [...s.slice(0, -2).split('+'), '+'] : s.split('+');
  return parts
    .map(k => {
      if (!k) return '+';
      return GLYPHS[k.toLowerCase()] ?? (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1));
    })
    .join('+');
}
