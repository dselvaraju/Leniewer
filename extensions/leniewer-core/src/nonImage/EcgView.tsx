import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon, PALETTES, Select } from '../ui';
import type { EcgGroup } from './data/ecg';
import { ecgGutter, EcgLayout, hiddenLeads, LARGE, layoutEcg, SMALL, timeToX, valueToY } from './data/ecgLayout';
import { OpenProblem } from './data/problem';
import { MessageState } from './MessageState';
import { keepNavigationKeys } from './scrollKeys';

/** Viewports are black in every theme, so the dark palette applies in all of them. */
const INK = PALETTES.reading;

function verticalLines(ctx: CanvasRenderingContext2D, from: number, to: number, step: number, x0: number, h: number) {
  ctx.beginPath();
  for (let i = Math.floor(from / step); i * step <= to; i++) {
    const x = x0 + i * step - from;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  ctx.stroke();
}

/** Draws the part of the recording that is scrolled into view. */
function draw(
  canvas: HTMLCanvasElement,
  group: EcgGroup,
  layout: EcgLayout,
  size: { w: number; h: number },
  scroll: { x: number; y: number },
  gutter: number
) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(size.w * dpr);
  canvas.height = Math.round(size.h * dpr);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = INK.viewport;
  ctx.fillRect(0, 0, size.w, size.h);
  const traceW = Math.min(size.w - gutter, layout.width - scroll.x);
  const bottom = Math.min(size.h, layout.height - scroll.y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(gutter, 0, traceW + 1, size.h);
  ctx.clip();

  const large = layout.box * LARGE;
  ctx.lineWidth = 1;
  for (const [step, colour] of [
    [layout.box, INK.line],
    [large, INK.textLow],
  ] as const) {
    ctx.strokeStyle = colour;
    ctx.globalAlpha = step === large ? 0.6 : 1;
    verticalLines(ctx, scroll.x, scroll.x + traceW, step, gutter, bottom);
    // No amplitude lines without a calibration: they would claim a value.
    if (group.calibrated) {
      ctx.beginPath();
      for (let i = Math.floor(scroll.y / step); i * step - scroll.y <= bottom; i++) {
        ctx.moveTo(gutter, i * step - scroll.y);
        ctx.lineTo(gutter + traceW, i * step - scroll.y);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = INK.textHigh;
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  const pxPerSample = timeToX(1 / group.frequency, layout);
  const first = Math.max(0, Math.floor(scroll.x / pxPerSample) - 1);
  const last = Math.min(group.sampleCount - 1, Math.ceil((scroll.x + traceW) / pxPerSample) + 1);
  // More than two samples to a pixel: draw the lowest and highest of each pixel, so no spike is lost.
  const bucket = Math.max(1, Math.floor(1 / pxPerSample / 2));
  group.leads.forEach((lead, i) => {
    const row = layout.rows[i];
    if (lead.notDrawn) return;
    const y = (v: number) => valueToY(v, row, layout) - scroll.y;
    const x = (s: number) => gutter + s * pxPerSample - scroll.x;
    ctx.beginPath();
    let pen = false;
    const point = (s: number) => {
      const v = lead.values[s];
      if (Number.isNaN(v)) pen = false;
      else if (pen) ctx.lineTo(x(s), y(v));
      else {
        ctx.moveTo(x(s), y(v));
        pen = true;
      }
    };
    for (let s = first - (first % bucket); s <= last; s += bucket) {
      if (bucket === 1) {
        point(s);
        continue;
      }
      const { values } = lead;
      let lo = -1;
      let hi = -1;
      for (let k = s; k < Math.min(s + bucket, group.sampleCount); k++) {
        if (Number.isNaN(values[k])) continue;
        if (lo < 0 || values[k] < values[lo]) lo = k;
        if (hi < 0 || values[k] > values[hi]) hi = k;
      }
      if (lo < 0) {
        pen = false;
        continue;
      }
      point(Math.min(lo, hi));
      if (lo !== hi) point(Math.max(lo, hi));
    }
    ctx.stroke();
  });
  ctx.restore();
}

/** Space taken by the notices under the traces; they scroll inside it (see .lw-item-foot--ecg). */
const traceHeight = (pane: number) => pane * 0.6 - 32;

/** "line at +9.0 mV" fits on one line beside the trace. */
const SHIFT_NOTE_LENGTH = 13;

/** The recording, or a plain statement that this pane has no room for it. */
function Recording({ group }: { group: EcgGroup }) {
  const pane = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  useLayoutEffect(() => {
    const el = pane.current!;
    const measure = () => setSize({ width: el.clientWidth, height: traceHeight(el.clientHeight) });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Which leads are shifted does not depend on the size.
  const notes = useMemo(
    () => group.calibrated && layoutEcg(group, { width: 1, height: 1 }).rows.some((r, i) => r.middle !== 0 && !group.leads[i].notDrawn),
    [group]
  );
  const longest = Math.max(...group.leads.map(l => l.name.length), notes ? SHIFT_NOTE_LENGTH : 0);
  const gutter = size && ecgGutter(longest, size);
  return (
    <div ref={pane} className="lw-item-body">
      {gutter !== undefined && <Traces group={group} gutter={gutter} />}
      {size && gutter === undefined && (
        <div className="lw-item-msg" role="alert" data-cy="lw-ecg-too-small">
          <Icon name="info" size={28} />
          <div className="lw-item-msg-why">This pane is too small to show the ECG.</div>
          <div>Make the window larger, close the series list, or choose a layout with fewer panes.</div>
        </div>
      )}
    </div>
  );
}

const signed = (mv: number) => `${mv > 0 ? '+' : '−'}${Math.abs(mv).toFixed(1)} mV`;

function Traces({ group, gutter }: { group: EcgGroup; gutter: number }) {
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [scroll, setScroll] = useState({ x: 0, y: 0 });
  const layout = useMemo(() => layoutEcg(group, { width: size.w - gutter - 8, height: size.h }), [group, size, gutter]);

  useLayoutEffect(() => {
    const el = scroller.current!;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (size.w > gutter && size.h) draw(canvas.current!, group, layout, size, scroll, gutter);
  }, [group, layout, size, scroll, gutter]);

  const from = (scroll.x / layout.box) * SMALL.seconds;
  const to = Math.min(group.duration, ((scroll.x + size.w - gutter) / layout.box) * SMALL.seconds);
  const beyond = group.leads.filter((_, i) => layout.rows[i].beyondRow).map(l => l.name);
  // The middle line of a row is 0 mV, except where the whole trace sits away from it.
  const shift = (i: number) => (group.calibrated && !group.leads[i].notDrawn ? layout.rows[i].middle : 0);
  const shifted = group.leads.filter((_, i) => shift(i) !== 0).map(l => l.name);
  const hidden = hiddenLeads(layout.rows, { top: scroll.y, height: size.h });
  const overflows = size.h > 0 && layout.height > size.h + 1;
  return (
    <>
      <div
        ref={scroller}
        className="lw-ecg-scroll"
        tabIndex={0}
        aria-label="ECG recording"
        onKeyDown={keepNavigationKeys}
        onScroll={e => setScroll({ x: e.currentTarget.scrollLeft, y: e.currentTarget.scrollTop })}
      >
        {/* As large as the whole recording; the canvas stays put and shows the visible part. */}
        <div style={{ width: Math.max(size.w, layout.width + gutter), height: Math.max(size.h, layout.height) }}>
          <canvas
            ref={canvas}
            role="img"
            aria-label={`ECG traces: ${group.leads.map(l => l.name).join(', ')}`}
            style={{ width: size.w, height: size.h }}
            data-cy="lw-ecg-canvas"
            data-box-px={layout.box}
            data-gutter-px={gutter}
            data-calibrated={group.calibrated}
          />
          <div className="lw-ecg-names" style={{ width: gutter, height: layout.height, marginTop: -size.h }}>
            {group.leads.map((lead, i) => (
              <div
                key={i}
                className="lw-ecg-name"
                style={{ top: layout.rows[i].middleY }}
                data-cy="lw-ecg-lead"
                data-middle-y={layout.rows[i].middleY}
                data-middle-value={layout.rows[i].middle}
              >
                {lead.name}
                {lead.notDrawn && <span className="lw-ecg-note">{lead.notDrawn}</span>}
                {shift(i) !== 0 && <span className="lw-ecg-note">line at {signed(shift(i))}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
      {overflows && (
        <div className="lw-ecg-hidden" role="status" data-cy="lw-ecg-hidden">
          {(['below', 'above'] as const).map(where => {
            const names = hidden[where].map(i => group.leads[i].name);
            return (
              names.length > 0 && (
                <button
                  key={where}
                  type="button"
                  data-cy={`lw-ecg-hidden-${where}`}
                  onClick={() => scroller.current!.scrollBy({ top: (where === 'below' ? 0.8 : -0.8) * size.h })}
                >
                  {where === 'below' ? '↓' : '↑'} {names.length} {names.length === 1 ? 'lead' : 'leads'} not fully shown {where}:{' '}
                  {names.join(', ')}
                </button>
              )
            );
          })}
        </div>
      )}
      <div className="lw-item-foot lw-item-foot--ecg" data-cy="lw-ecg-scale">
        {!group.calibrated && (
          <span className="lw-chip lw-chip--warning" data-cy="lw-ecg-uncalibrated">
            Amplitude not calibrated
          </span>
        )}
        {group.skewed && (
          <span className="lw-ecg-warning" data-cy="lw-ecg-skew">
            Timing offsets between leads are in the file but not applied.
          </span>
        )}
        {shifted.length > 0 && (
          <span className="lw-ecg-warning" data-cy="lw-ecg-shifted">
            Shifted off 0 mV to fit: {shifted.join(', ')}.
          </span>
        )}
        <span>{group.calibrated ? 'Small box 0.04 s, 0.1 mV. Large box 0.2 s, 0.5 mV.' : 'Small box 0.04 s. Large box 0.2 s.'}</span>
        <span className="lw-mono" data-cy="lw-ecg-range">
          {from.toFixed(1)}–{to.toFixed(1)} s of {group.duration.toFixed(1)} s
        </span>
        {beyond.length > 0 && <span>Runs beyond its row: {beyond.join(', ')}.</span>}
      </div>
    </>
  );
}

export function EcgView({ name, groups }: { name: string; groups: (EcgGroup | OpenProblem)[] }) {
  const [index, setIndex] = useState(() => Math.max(0, groups.findIndex(g => !(g instanceof OpenProblem))));
  const group = groups[index];
  const title = (g: EcgGroup | OpenProblem, i: number) => {
    const label = g instanceof OpenProblem ? 'cannot be shown' : g.label;
    return `Recording ${i + 1} of ${groups.length}${label ? `: ${label}` : ''}`;
  };
  return (
    <div className="lw-item-body" data-cy="lw-ecg">
      {groups.length > 1 && (
        <div className="lw-item-bar">
          <Select
            value={String(index)}
            onValueChange={v => setIndex(Number(v))}
            options={groups.map((g, i) => ({ value: String(i), label: title(g, i) }))}
            aria-label="Recording shown"
            data-cy="lw-ecg-group"
          />
        </div>
      )}
      {group instanceof OpenProblem ? <MessageState name={name} problem={group} /> : <Recording key={index} group={group} />}
    </div>
  );
}
