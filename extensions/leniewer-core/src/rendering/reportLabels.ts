import { drawing, state, utilities } from '@cornerstonejs/tools';

/**
 * Labels of a report's measurements on the image. The engine's own could cover
 * each other, stopped at five values and named none of them reliably.
 */
type Label = { label?: string; value?: string };
type Box = { x: number; y: number; width: number; height: number };

const GAP = 8;
const numbers = new WeakMap<object, number>();

/** Every value with its name. */
export const labelLines = (labels: Label[] = []): string[] =>
  labels
    .map(({ label = '', value = '' }) => {
      const name = label === 'CORNERSTONEFREETEXT' ? '' : label;
      const text = `${value}`.trim();
      // Without a number the engine leaves the unit alone.
      const stated = text && !/^\d/.test(text) && /^\s/.test(`${value}`) ? `not stated (${text})` : text;
      return [name, stated].filter(Boolean).join(': ');
    })
    .filter(Boolean);

/** Each label carries the number that its measurement has in the report's list, if there is more than one. */
export function numberLabels(measurements: any[]) {
  measurements.forEach((m, n) => {
    if (m.labels && measurements.length > 1) numbers.set(m.labels, n + 1);
  });
}

const drawn = new WeakMap<object, Box[]>();
const meet = (a: Box, b: Box) => a.x < b.x + b.width + GAP && b.x < a.x + a.width + GAP && a.y < b.y + b.height + GAP && b.y < a.y + a.height + GAP;

export function installReportLabels() {
  const tool: any = (state as any).tools?.DICOMSRDisplay?.toolClass;
  if (!tool || tool.prototype.leniewerLabels) return;
  tool.prototype.leniewerLabels = true;
  tool.prototype.renderTextBox = function (helper: any, viewport: any, points: any[], adapt: any, annotation: any, styleSpecifier: any, options: any = {}) {
    if (!points?.length || !annotation) return;
    const labels = annotation.data?.labels ?? [];
    const lines = labelLines(labels);
    if (!lines.length) return;
    const number = numbers.get(labels);
    if (number) lines[0] = `${number}. ${lines[0]}`;
    const outline = typeof adapt === 'function' ? adapt(points) : points;
    // A new helper for every drawing of a pane: the labels drawn with it so far.
    const boxes = drawn.get(helper) ?? [];
    drawn.set(helper, boxes);
    const style = { ...this.getLinkedTextBoxStyle(styleSpecifier, annotation), color: options.color };
    const draw = (at: any): Box => drawing.drawLinkedTextBox(helper, annotation.annotationUID, '1', lines, at, points as any, {}, style) as any;
    const { clientWidth, clientHeight } = viewport.canvas;
    const first = utilities.drawing.getTextBoxCoordsCanvas(outline as any);
    let box = draw(first);
    const { width, height } = box;
    const [dx, dy] = [box.x - first[0], box.y - first[1]];
    // The nearest free place: beside the outline, else down or up from there, else in the next column.
    const x0 = Math.max(0, Math.min(box.x, clientWidth - width));
    const y0 = Math.max(0, Math.min(box.y, clientHeight - height));
    const inside = (b: Box) => b.x >= 0 && b.y >= 0 && b.x + width <= clientWidth && b.y + height <= clientHeight;
    const columns = [x0, ...boxes.flatMap(b => [b.x + b.width + GAP + 1, b.x - width - GAP - 1])];
    const rows = [y0, ...boxes.flatMap(b => [b.y + b.height + GAP + 1, b.y - height - GAP - 1])];
    const places = columns
      .flatMap(x => rows.map(y => ({ x, y, width, height })))
      .filter(b => inside(b) && !boxes.some(o => meet(b, o)))
      .sort((a, b) => Math.hypot(a.x - x0, a.y - y0) - Math.hypot(b.x - x0, b.y - y0));
    const place = places[0] ?? { x: x0, y: y0 };
    if (place.x !== box.x || place.y !== box.y) box = draw([place.x - dx, place.y - dy]);
    boxes.push({ x: box.x, y: box.y, width: box.width, height: box.height });
    const { x, y } = box;
    annotation.data.handles.textBox = {
      worldPosition: viewport.canvasToWorld([place.x - dx, place.y - dy]),
      worldBoundingBox: {
        topLeft: viewport.canvasToWorld([x, y]),
        topRight: viewport.canvasToWorld([x + width, y]),
        bottomLeft: viewport.canvasToWorld([x, y + height]),
        bottomRight: viewport.canvasToWorld([x + width, y + height]),
      },
    };
  };
}
