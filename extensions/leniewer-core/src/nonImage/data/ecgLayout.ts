import type { EcgGroup } from './ecg';

/**
 * Where an ECG goes on screen. A small box is always 0.04 s wide and 0.1 mV
 * high and always square, so the shape of the trace is the one a reader knows
 * from paper. When a recording does not fit, the view scrolls; a box never
 * changes its meaning.
 */
export const SMALL = { seconds: 0.04, mv: 0.1 };
export const LARGE = 5; // small boxes in a large box
const BOX_PX = { min: 4, max: 10 };
/** Large boxes a row may take above or below its middle; larger swings run over the next row. */
const MAX_FROM_MIDDLE = 12;

export type EcgRow = {
  /** Distance of the middle line from the top of the recording, in px. */
  middleY: number;
  /** The value drawn on the middle line: mV, or a sample value when not calibrated. */
  middle: number;
  top: number;
  height: number;
  beyondRow: boolean;
};

export type EcgLayout = { box: number; pxPerUnit: number; width: number; height: number; rows: EcgRow[] };

function median(values: Float32Array): number {
  const step = Math.max(1, Math.floor(values.length / 5000));
  const picked: number[] = [];
  for (let i = 0; i < values.length; i += step) if (!Number.isNaN(values[i])) picked.push(values[i]);
  picked.sort((a, b) => a - b);
  return picked[picked.length >> 1] ?? 0;
}

export function layoutEcg(group: EcgGroup, available: { width: number; height: number }): EcgLayout {
  const { calibrated, leads, duration } = group;
  // Not calibrated: one shared scale for all leads, the widest one filling four large boxes.
  const widest = Math.max(...leads.map(l => l.max - l.min)) || 1;
  const largeUnits = calibrated ? SMALL.mv * LARGE : widest / 4;
  const sized = leads.map(lead => {
    if (lead.notDrawn) return { middle: 0, up: 1, down: 1, beyondRow: false };
    const m = median(lead.values);
    // Middle on a large grid line, on 0 mV itself unless the whole trace sits away from it.
    const middle = calibrated ? Math.round(m / largeUnits) * largeUnits : m;
    // The small allowance keeps an exact 0.5 mV from claiming another box through rounding.
    const up = Math.max(1, Math.ceil((lead.max - middle) / largeUnits - 1e-4));
    const down = Math.max(1, Math.ceil((middle - lead.min) / largeUnits - 1e-4));
    return {
      middle,
      up: Math.min(up, MAX_FROM_MIDDLE),
      down: Math.min(down, MAX_FROM_MIDDLE),
      beyondRow: up > MAX_FROM_MIDDLE || down > MAX_FROM_MIDDLE,
    };
  });

  // The whole recording and all leads at once when that leaves the boxes readable.
  const boxesAcross = duration / SMALL.seconds;
  const boxesDown = LARGE * sized.reduce((n, r) => n + r.up + r.down, 1);
  const fit = Math.min(available.width / boxesAcross, available.height / boxesDown);
  const box = Math.min(BOX_PX.max, Math.max(BOX_PX.min, fit));
  const largePx = box * LARGE;

  let top = largePx; // room above the first trace
  const rows = sized.map(({ middle, up, down, beyondRow }) => {
    const row = { middleY: top + up * largePx, middle, top, height: (up + down) * largePx, beyondRow };
    top += row.height;
    return row;
  });
  return { box, pxPerUnit: largePx / largeUnits, width: boxesAcross * box, height: top, rows };
}

export const timeToX = (seconds: number, layout: EcgLayout) => (seconds / SMALL.seconds) * layout.box;
export const valueToY = (value: number, row: EcgRow, layout: EcgLayout) =>
  row.middleY - (value - row.middle) * layout.pxPerUnit;

/** Below this the trace area cannot be read: under a second of recording, or no room for one lead. */
const MIN_TRACE = { width: 100, height: 100 };
const GUTTER = { min: 48, max: 200, share: 0.4 };

/** Width of the lead names beside the traces, never more than its share of the pane. Undefined when the pane is too small. */
export function ecgGutter(longestName: number, pane: { width: number; height: number }): number | undefined {
  const wanted = Math.min(GUTTER.max, longestName * 8 + 16, pane.width * GUTTER.share);
  const gutter = Math.max(GUTTER.min, Math.floor(wanted));
  return pane.width - gutter - 8 >= MIN_TRACE.width && pane.height >= MIN_TRACE.height ? gutter : undefined;
}

/** The leads not wholly in view, above and below the visible part. */
export function hiddenLeads(rows: EcgRow[], view: { top: number; height: number }) {
  const all = rows.map((r, i) => ({ i, top: r.top, bottom: r.top + r.height }));
  return {
    above: all.filter(r => r.top < view.top - 1).map(r => r.i),
    below: all.filter(r => r.top >= view.top - 1 && r.bottom > view.top + view.height + 1).map(r => r.i),
  };
}
