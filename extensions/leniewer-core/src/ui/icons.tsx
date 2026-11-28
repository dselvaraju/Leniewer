import React from 'react';

/**
 * Leniewer icon set (Darkroom). 20 px grid, 1.5 px stroke, square ends,
 * outlined at rest; the active state is shown by colour, not by a new shape.
 *
 * Imaging tools are drawn for Leniewer. Names follow our own vocabulary; the
 * engine's tool definitions refer to icons by its names, so ENGINE_NAMES maps
 * those onto ours. Every glyph used anywhere in Leniewer must come from here.
 */
const g = (...children: React.ReactNode[]) => <>{children.map((c, i) => <React.Fragment key={i}>{c}</React.Fragment>)}</>;
const P = (d: string, extra: React.SVGProps<SVGPathElement> = {}) => <path d={d} {...extra} />;
const dot = (cx: number, cy: number, r = 1.25) => <circle cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />;

const GLYPHS: Record<string, React.ReactNode> = {
  // Navigate
  window: g(<circle cx="10" cy="10" r="7" />, P('M10 3v14'), P('M10 4.25a5.75 5.75 0 0 1 0 11.5z', { fill: 'currentColor', stroke: 'none' })),
  presets: g(<circle cx="10" cy="10" r="7" />, P('M10 3v14'), P('M13 7.5h2M13 10h2.5M13 12.5h2')),
  zoom: g(<circle cx="8.5" cy="8.5" r="5" />, P('M12.25 12.25L17 17'), P('M6.5 8.5h4M8.5 6.5v4')),
  pan: g(P('M10 2.5v15M2.5 10h15'), P('M7.75 4.75L10 2.5l2.25 2.25M7.75 15.25L10 17.5l2.25-2.25M4.75 7.75L2.5 10l2.25 2.25M15.25 7.75L17.5 10l-2.25 2.25')),
  scroll: g(<rect x="5" y="2.75" width="10" height="14.5" rx="1" />, P('M8 6.5h4M8 10h4M8 13.5h4')),
  magnify: g(<circle cx="10" cy="10" r="7" />, <circle cx="10" cy="10" r="3" />),
  reset: g(P('M4 10a6 6 0 1 0 1.8-4.3'), P('M4 3.5v3h3')),
  // Image
  invert: g(<rect x="3" y="3" width="14" height="14" rx="1" />, P('M3 17L17 3V17z', { fill: 'currentColor', stroke: 'none' })),
  rotate: g(<rect x="3" y="8" width="9" height="9" rx="1" />, P('M8 3.5h3.5a5 5 0 0 1 5 5V11'), P('M14.5 9.25L16.5 11.25l2-2')),
  flip: g(P('M10 2.5v15', { strokeDasharray: '2 2' }), P('M7.5 5L3 15h4.5zM12.5 5L17 15h-4.5z')),
  cine: g(<circle cx="10" cy="10" r="7" />, P('M8.25 7v6l5-3z', { fill: 'currentColor', stroke: 'none' })),
  capture: g(<rect x="2.75" y="5.5" width="14.5" height="11" rx="1" />, P('M7 5.5l1.25-2.25h3.5L13 5.5'), <circle cx="10" cy="11" r="3" />),
  // Measure
  length: g(P('M4 16L16 4'), P('M2.5 14.5l3 3M14.5 2.5l3 3')),
  bidirectional: g(P('M4 16L16 4'), P('M7 7l6 6')),
  angle: g(P('M3.5 16.5h13M3.5 16.5L13 4'), P('M8.5 16.5a5 5 0 0 0-1.9-3.9')),
  cobb: g(P('M3 6.5l7 2.5M17 4.5l-7 4.5'), P('M4 15l6-2M16 16l-6-3'), dot(10, 9), dot(10, 13)),
  ellipse: g(<ellipse cx="10" cy="10" rx="7.5" ry="5" />),
  rectangle: g(<rect x="3" y="5" width="14" height="10" />),
  circle: g(<circle cx="10" cy="10" r="6.5" />),
  freehand: g(P('M4.5 12C2.5 8 6 3.5 10 4.5s7 3 5 7-6 5.5-8.5 4-.5-3 1.5-2.5')),
  probe: g(<circle cx="10" cy="10" r="2.5" />, P('M10 2.5v3.5M10 14v3.5M2.5 10H6M14 10h3.5')),
  // Annotate
  arrow: g(P('M4 16L15.5 4.5'), P('M9.5 4.5h6v6')),
  calibrate: g(P('M2.5 7.5h15v5h-15z'), P('M5.5 7.5v2.5M8.5 7.5v1.5M11.5 7.5v2.5M14.5 7.5v1.5')),
  tags: g(P('M3 4.5h14M3 8.5h14M3 12.5h9M3 16.5h6')),
  // Views
  layout: g(<rect x="2.75" y="3.75" width="14.5" height="12.5" rx="1" />, P('M10 3.75v12.5M2.75 10h14.5')),
  mpr: g(P('M10 2.75l7 3.75-7 3.75-7-3.75z'), P('M3 10.25l7 3.75 7-3.75'), P('M3 14l7 3.25L17 14')),
  volume: g(P('M10 2.75l6.5 3.5v7.5L10 17.25l-6.5-3.5v-7.5z'), P('M3.5 6.25L10 9.75l6.5-3.5M10 9.75v7.5')),
  mip: g(<rect x="3" y="3" width="14" height="14" rx="1" />, P('M3 7h14M3 10h14M3 13h14', { strokeOpacity: 0.45 }), P('M7 17V9.5l3 2 3-4.5V17')),
  fusion: g(<circle cx="7.5" cy="10" r="5" />, <circle cx="12.5" cy="10" r="5" />),
  crosshairs: g(<circle cx="10" cy="10" r="6" />, P('M10 1.75v5M10 13.25v5M1.75 10h5M13.25 10h5')),
  // Compare
  sync: g(P('M7.5 12.5l5-5'), P('M9 5.5l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5L13.5 10M11 14.5l-1.5 1.5A3.2 3.2 0 0 1 5 11.5L6.5 10')),
  'ref-lines': g(<rect x="2.75" y="2.75" width="14.5" height="14.5" rx="1" />, P('M2.75 12l14.5-5', { strokeDasharray: '2.5 2' })),
  overlays: g(<rect x="2.75" y="2.75" width="14.5" height="14.5" rx="1" />, P('M5.5 6h4M5.5 8.5h2.5M10.5 14h4M12 11.5h2.5')),
  // Interface
  more: g(dot(4.5, 10), dot(10, 10), dot(15.5, 10)),
  'chevron-left': g(P('M12.5 4.5L7 10l5.5 5.5')),
  'chevron-right': g(P('M7.5 4.5L13 10l-5.5 5.5')),
  'chevron-down': g(P('M4.5 7.5L10 13l5.5-5.5')),
  undo: g(P('M4 8.5h8a4.5 4.5 0 0 1 0 9H8'), P('M7.5 5L4 8.5 7.5 12')),
  redo: g(P('M16 8.5H8a4.5 4.5 0 0 0 0 9h4'), P('M12.5 5L16 8.5 12.5 12')),
  settings: g(P('M3 5.5h8M15 5.5h2M3 14.5h2M9 14.5h8'), <circle cx="13" cy="5.5" r="2" />, <circle cx="7" cy="14.5" r="2" />),
  refresh: g(P('M16 10a6 6 0 1 1-1.8-4.3'), P('M16 3.5v3h-3')),
  upload: g(P('M10 13V3M6 7l4-4 4 4'), P('M3 12.5v4.5h14v-4.5')),
  folder: g(P('M2.75 5.5V16h14.5V7.25H10L8.5 4.25H2.75z')),
  history: g(<circle cx="10" cy="10" r="7" />, P('M10 6v4.25l2.75 2')),
  close: g(P('M5 5l10 10M15 5L5 15')),
  check: g(P('M4 10.5l4 4 8-9')),
  search: g(<circle cx="8.5" cy="8.5" r="5.25" />, P('M12.25 12.25L17 17')),
  eye: g(P('M2.5 10s2.75-5.25 7.5-5.25S17.5 10 17.5 10 14.75 15.25 10 15.25 2.5 10 2.5 10z'), <circle cx="10" cy="10" r="2.25" />),
  'eye-off': g(P('M2.5 10s2.75-5.25 7.5-5.25S17.5 10 17.5 10 14.75 15.25 10 15.25 2.5 10 2.5 10z', { strokeOpacity: 0.5 }), P('M3.5 3.5l13 13')),
  trash: g(P('M3.5 5.5h13M8 5.5V3.25h4V5.5'), P('M5 5.5l.75 11.25h8.5L15 5.5'), P('M8.5 8.5v5.5M11.5 8.5v5.5')),
  keyboard: g(<rect x="2.25" y="5" width="15.5" height="10" rx="1" />, P('M5 8h1M8 8h1M11 8h1M14 8h1M5 10.5h1M14 10.5h1M7.5 12.5h5M8 10.5h4')),
  mouse: g(<rect x="5.5" y="2.75" width="9" height="14.5" rx="4.5" />, P('M10 2.75v5.5M5.5 8.25h9')),
  info: g(<circle cx="10" cy="10" r="7" />, P('M10 9v5'), dot(10, 6.25, 1)),
  command: g(<rect x="2.75" y="3.75" width="14.5" height="12.5" rx="1" />, P('M6 8l2.5 2L6 12M10 12h4')),
  'panel-left': g(<rect x="2.75" y="3.75" width="14.5" height="12.5" rx="1" />, P('M7.5 3.75v12.5')),
  'panel-right': g(<rect x="2.75" y="3.75" width="14.5" height="12.5" rx="1" />, P('M12.5 3.75v12.5')),
  findings: g(P('M4 4.5h12M4 10h12M4 15.5h7'), dot(16, 15.5, 1.25)),
  star: g(P('M10 2.75l2.1 4.3 4.65.65-3.37 3.3.8 4.65L10 13.45l-4.18 2.2.8-4.65-3.37-3.3 4.65-.65z', { strokeLinejoin: 'round' })),
  target: g(<circle cx="10" cy="10" r="6" />, P('M10 2v4M10 14v4M2 10h4M14 10h4')),
  // Room light (theme)
  room: g(<rect x="2.75" y="4" width="14.5" height="9.5" rx="1" />, P('M7 16.5h6M10 13.5v3'), P('M6 8.75h8', { strokeOpacity: 0.6 })),
  moon: g(P('M15.5 12.25A6.5 6.5 0 0 1 7.75 4.5a6.5 6.5 0 1 0 7.75 7.75z')),
  sun: g(<circle cx="10" cy="10" r="3.25" />, P('M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4')),
  lamp: g(P('M6 3.5h8l2 6H4z'), P('M10 9.5v6M6.5 16.5h7')),
  // Fallback: a neutral square, never the engine's glyph.
  unknown: g(<rect x="4.5" y="4.5" width="11" height="11" rx="1" strokeDasharray="2 2" />),
};

/** The engine's icon names (used in its tool definitions) mapped onto ours. */
const ENGINE_NAMES: Record<string, string> = {
  'tool-window-level': 'window',
  'tool-zoom': 'zoom',
  'tool-move': 'pan',
  'tool-stack-scroll': 'scroll',
  'tool-magnify': 'magnify',
  'tool-reset': 'reset',
  'tool-invert': 'invert',
  'tool-rotate-right': 'rotate',
  'tool-flip-horizontal': 'flip',
  'tool-cine': 'cine',
  'tool-capture': 'capture',
  'tool-length': 'length',
  'tool-bidirectional': 'bidirectional',
  'tool-angle': 'angle',
  'icon-tool-cobb-angle': 'cobb',
  'tool-cobb-angle': 'cobb',
  'tool-ellipse': 'ellipse',
  'tool-rectangle': 'rectangle',
  'tool-circle': 'circle',
  'icon-tool-freehand-roi': 'freehand',
  'tool-freehand-roi': 'freehand',
  'tool-probe': 'probe',
  'tool-annotate': 'arrow',
  'tool-calibration': 'calibrate',
  'dicom-tag-browser': 'tags',
  'tool-layout': 'layout',
  'layout-advanced-mpr': 'mpr',
  'layout-advanced-3d-main': 'volume',
  'CT-MIP': 'mip',
  'tool-fusion-color': 'fusion',
  'tool-crosshair': 'crosshairs',
  link: 'sync',
  'tool-referenceLines': 'ref-lines',
  'toggle-dicom-overlay': 'overlays',
  'tool-more-menu': 'more',
  'leniewer-key-image': 'star',
};

export function hasIcon(name: string) {
  return !!GLYPHS[ENGINE_NAMES[name] ?? name];
}

export function Icon({
  name,
  size = 20,
  className,
  title,
  ...rest
}: { name: string; size?: number; className?: string; title?: string } & React.SVGProps<SVGSVGElement>) {
  const glyph = GLYPHS[ENGINE_NAMES[name] ?? name] ?? GLYPHS.unknown;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="square"
      strokeLinejoin="miter"
      className={['lw-icon', className].filter(Boolean).join(' ')}
      data-icon={ENGINE_NAMES[name] ?? name}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      {...rest}
    >
      {title && <title>{title}</title>}
      {glyph}
    </svg>
  );
}

export const ICON_NAMES = Object.keys(GLYPHS);
