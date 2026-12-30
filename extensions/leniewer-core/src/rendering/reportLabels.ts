import { drawing, state, utilities } from '@cornerstonejs/tools';
import type { Label } from '../nonImage/reportContent';

/**
 * Labels of a report's measurements on the image. The engine's own could cover
 * each other, stopped at five values and named none of them reliably.
 */
type Box = { x: number; y: number; width: number; height: number };

const GAP = 8;
/** More lines than this in one label would hide the image. */
const MOST_LINES = 8;
/** With more labels than this on one image, the rest are numbers, so that the image can still be seen. */
const MOST = 8;
const numbers = new WeakMap<object, number>();

/** Every value with its name. */
export const labelLines = (labels: Label[] = []): string[] => labels.map(({ label, value }) => [label, value].filter(Boolean).join(': ')).filter(Boolean);

/** Lines too long for the pane go on in the next row. */
const wrap = (lines: string[], most: number) =>
  lines.flatMap(line => {
    const rows = [''];
    for (const word of line.split(' ')) {
      const row = rows[rows.length - 1];
      if (row && row.length + word.length + 1 > most) rows.push(word);
      else rows[rows.length - 1] = row ? `${row} ${word}` : word;
    }
    return rows;
  });

/** Each label carries the number that its measurement has in the report's list, if there is more than one. */
export function numberLabels(measurements: any[]) {
  measurements.forEach((m, n) => {
    if (m.labels && measurements.length > 1) numbers.set(m.labels, n + 1);
  });
}

const drawn = new WeakMap<object, Box[]>();
const words = new WeakMap<object, Box[]>();
/** The text in the corners of the pane, such as the name and the image number: labels keep off it. */
function cornerText(element: HTMLElement): Box[] {
  const from = element.getBoundingClientRect();
  const pane = element.closest('[data-cy=viewport-pane]') ?? element;
  return [...pane.querySelectorAll('.viewport-overlay [data-part], .lw-dsb, .orientation-marker-value')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => ({ x: r.x - from.x, y: r.y - from.y, width: r.width, height: r.height }));
}
const meet = (a: Box, b: Box) => a.x < b.x + b.width + GAP && b.x < a.x + a.width + GAP && a.y < b.y + b.height + GAP && b.y < a.y + a.height + GAP;

export function installReportLabels() {
  const tool: any = (state as any).tools?.DICOMSRDisplay?.toolClass;
  if (!tool || tool.prototype.leniewerLabels) return;
  tool.prototype.leniewerLabels = true;
  tool.prototype.renderTextBox = function (helper: any, viewport: any, points: any[], adapt: any, annotation: any, styleSpecifier: any, options: any = {}) {
    if (!points?.length || !annotation) return;
    const labels = annotation.data?.labels ?? [];
    let lines = labelLines(labels.filter((l: Label) => !l.extra));
    const number = numbers.get(labels);
    if (number) lines[0] = `${number}. ${lines[0] ?? ''}`.trim();
    if (!lines.length) return;
    if (lines.length > MOST_LINES) lines.splice(MOST_LINES - 1, lines.length, 'more in the list above');
    const outline = typeof adapt === 'function' ? adapt(points) : points;
    // A new helper for every drawing of a pane: the labels drawn with it so far.
    const boxes = drawn.get(helper) ?? [];
    drawn.set(helper, boxes);
    const corners = words.get(helper) ?? cornerText(viewport.element);
    words.set(helper, corners);
    const taken = [...corners, ...boxes];
    const style = { ...this.getLinkedTextBoxStyle(styleSpecifier, annotation), color: options.color };
    const draw = (at: any): Box => drawing.drawLinkedTextBox(helper, annotation.annotationUID, '1', lines, at, points as any, {}, style) as any;
    const { clientWidth, clientHeight } = viewport.canvas;
    const first = utilities.drawing.getTextBoxCoordsCanvas(outline as any);
    /** The nearest free place: beside the outline, else down or up from there, else in the next column. */
    const place = () => {
      const box = draw(first);
      const { width, height } = box;
      const x0 = Math.max(0, Math.min(box.x, clientWidth - width));
      const y0 = Math.max(0, Math.min(box.y, clientHeight - height));
      const inside = (b: Box) => b.x >= 0 && b.y >= 0 && b.x + width <= clientWidth && b.y + height <= clientHeight;
      const columns = [x0, ...taken.flatMap(b => [b.x + b.width + GAP + 1, b.x - width - GAP - 1])];
      const rows = [y0, ...taken.flatMap(b => [b.y + b.height + GAP + 1, b.y - height - GAP - 1])];
      const free = columns
        .flatMap(x => rows.map(y => ({ x, y, width, height })))
        .filter(inside)
        .sort((a, b) => Math.hypot(a.x - x0, a.y - y0) - Math.hypot(b.x - x0, b.y - y0))
        .find(b => !taken.some(o => meet(b, o)));
      return { box, at: free ?? (boxes.length || number ? undefined : { x: x0, y: y0 }) };
    };
    if (number && boxes.length >= MOST) lines = [`${number}`];
    const natural = draw(first);
    if (natural.width > 0.7 * clientWidth) lines = wrap(lines, Math.floor((Math.max(...lines.map(l => l.length)) * 0.7 * clientWidth) / natural.width));
    let { box, at } = place();
    if (!at && number) {
      // No room for all of it: its number, which the list above the image explains.
      lines = [`${number}`];
      ({ box, at } = place());
    }
    // No room even for that: out of sight, rather than over another value.
    at ??= { x: -9999, y: -9999 };
    const [left, top] = [at.x - (box.x - first[0]), at.y - (box.y - first[1])];
    if (at.x !== box.x || at.y !== box.y) box = draw([left, top]);
    if (at.x === -9999) return;
    boxes.push({ x: box.x, y: box.y, width: box.width, height: box.height });
    const { x, y, width, height } = box;
    annotation.data.handles.textBox = {
      worldPosition: viewport.canvasToWorld([left, top]),
      worldBoundingBox: {
        topLeft: viewport.canvasToWorld([x, y]),
        topRight: viewport.canvasToWorld([x + width, y]),
        bottomLeft: viewport.canvasToWorld([x, y + height]),
        bottomRight: viewport.canvasToWorld([x + width, y + height]),
      },
    };
  };
}
