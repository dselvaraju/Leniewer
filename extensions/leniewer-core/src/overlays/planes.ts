import { PLANE_COLOURS } from '../ui/tokens';

export type Plane = keyof typeof PLANE_COLOURS;

/** The plane a reformatted pane shows, also when it follows the images as acquired. */
export function planeOf(orientation: unknown): Plane | undefined {
  const name = typeof orientation === 'string' ? orientation.replace(/_reformat$/, '') : '';
  return name in PLANE_COLOURS ? (name as Plane) : undefined;
}

/** Axial at two thirds of the width, coronal over sagittal in the last third. */
const PLACES: Record<Plane, { x: number; y: number; width: number; height: number }> = {
  axial: { x: 0, y: 0, width: 2 / 3, height: 1 },
  coronal: { x: 2 / 3, y: 0, width: 1 / 3, height: 1 / 2 },
  sagittal: { x: 2 / 3, y: 1 / 2, width: 1 / 3, height: 1 / 2 },
};
const STAGE_NAMES = ['Planes of the body', 'Planes of the scan'];

/** Leniewer's arrangement for the three planes; which series they show stays as it was. */
export function arrangePlanes(protocol: any) {
  return {
    ...protocol,
    name: 'Planes',
    stages: protocol.stages.map((stage: any, i: number) => ({
      ...stage,
      name: STAGE_NAMES[i] ?? stage.name,
      viewportStructure: {
        layoutType: 'grid',
        properties: { rows: 2, columns: 3, layoutOptions: stage.viewports.map((v: any) => PLACES[planeOf(v.viewportOptions.orientation)!]) },
      },
    })),
  };
}

/** Each line of the crosshair in the colour of the plane it stands for, open around the centre. */
export function styleCrosshair({ toolGroupService, cornerstoneViewportService }: any) {
  const colourOf = (viewportId: string) => {
    const plane = planeOf(cornerstoneViewportService.getViewportInfo(viewportId)?.viewportOptions?.orientation);
    return plane ? PLANE_COLOURS[plane] : '#EEF1F1';
  };
  const group = toolGroupService.getToolGroup('mpr');
  // Named "viewport indicators": coloured dots, for which the pane now says its plane in words.
  group?.setToolConfiguration('Crosshairs', { referenceLinesCenterGapRadius: 46, viewportIndicators: false });
  // The tool takes this one out of its configuration when it is made, so it is set on the tool.
  const tool = group?.getToolInstance('Crosshairs');
  if (tool) tool._getReferenceLineColor = colourOf;
}
