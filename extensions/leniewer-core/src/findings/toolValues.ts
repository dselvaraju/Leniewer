import { cache, metaData, utilities } from '@cornerstonejs/core';
import { annotation, ToolGroupManager } from '@cornerstonejs/tools';
import { chooseTargets, mergeLines, Target } from './values';

const TOOL_NAMES: Record<string, string> = {
  Length: 'Length',
  Bidirectional: 'Long/short axis',
  Angle: 'Angle',
  CobbAngle: 'Cobb angle',
  EllipticalROI: 'Ellipse',
  RectangleROI: 'Rectangle',
  CircleROI: 'Circle',
  PlanarFreehandROI: 'Freehand',
  Probe: 'Probe',
  ArrowAnnotate: 'Arrow',
  SplineROI: 'Spline',
  LivewireContour: 'Livewire',
  UltrasoundDirectionalTool: 'US direction',
};
export const toolLabel = (toolName?: string) => TOOL_NAMES[toolName ?? ''] ?? toolName ?? 'Annotation';

/** Both read a list of targets, the others one. */
const TAKES_LIST = new Set(['RectangleROI', 'CircleROI']);

export const toolOf = (toolName: string): any =>
  ToolGroupManager.getAllToolGroups().find(g => g.hasTool(toolName))?.getToolInstance(toolName);

function describe(id: string, stats: any): Target {
  const imageId = id.startsWith('imageId:') ? id.slice('imageId:'.length) : cache.getVolume(utilities.getVolumeId(id))?.imageIds?.[0];
  const series: any = (imageId && metaData.get('generalSeriesModule', imageId)) ?? {};
  return { id, series: series.seriesInstanceUID, modality: series.modality ?? stats.Modality };
}

/** As the tools do before they write anything: an angle with a line still to be drawn is null. */
const workedOut = (stats: any) => !!stats && Object.keys(stats).length > 0 && (!('angle' in stats) || !!stats.angle);

/** The lines the tool itself writes on the image, all of them. An arrow has words and no value. */
export function valueLines(measurement: any): string[] {
  const { uid, toolName, referencedImageId, referenceSeriesUID, displayText } = measurement;
  if (toolName === 'ArrowAnnotate') return [];
  const data = annotation.state.getAnnotation(uid)?.data;
  const configuration = toolOf(toolName)?.configuration;
  if (!data || !configuration?.getTextLines) return mergeLines([displayText?.primary]);
  const targets = Object.entries(data.cachedStats ?? {}).filter(([, stats]) => workedOut(stats));
  const chosen = chooseTargets(targets.map(([id, stats]) => describe(id, stats)), { imageId: referencedImageId, series: referenceSeriesUID });
  // Bidirectional writes the reader's label among its values.
  const unlabelled = { ...data, label: undefined };
  return mergeLines(chosen.map(id => configuration.getTextLines(unlabelled, TAKES_LIST.has(toolName) ? [id] : id, configuration)));
}
