import React, { useEffect, useState } from 'react';

/**
 * Labels for hanging-protocol slots that no series filled, the way cleared
 * workstations do ("No R CC", "No prior L MLO"), so an empty pane reads as a
 * missing view rather than a viewer fault. Drawn over the viewport grid;
 * pointer events pass through so a series can still be dropped there.
 */
const VIEW = /^([RL])(CC|MLO|ML|LM|XCCL|SPOT)?(Prior)?$/;

export function slotLabel(selectorId?: string): string {
  if (!selectorId) return 'No matching series';
  const m = selectorId.match(VIEW);
  if (m && m[2]) return `No ${m[3] ? 'prior ' : ''}${m[1]} ${m[2]}`;
  if (/prior$/i.test(selectorId)) return 'No prior for comparison';
  return 'No matching series';
}

type Slot = { id: string; x: number; y: number; w: number; h: number; label: string };

export function EmptySlots({ servicesManager }) {
  const { viewportGridService, hangingProtocolService } = servicesManager.services;
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    const read = () => {
      const state = viewportGridService.getState();
      if (!state?.isHangingProtocolLayout) return setSlots([]);
      const stage = hangingProtocolService.getActiveProtocol?.()?.stage;
      const out: Slot[] = [];
      let i = 0;
      state.viewports?.forEach((vp, id) => {
        const empty = !(vp?.displaySetInstanceUIDs ?? []).length;
        if (empty && stage?.viewports?.[i]) {
          out.push({
            id,
            x: vp.x ?? 0,
            y: vp.y ?? 0,
            w: vp.width ?? 1,
            h: vp.height ?? 1,
            label: slotLabel(stage.viewports[i].displaySets?.[0]?.id),
          });
        }
        i++;
      });
      setSlots(out);
    };
    read();
    const subs = [
      viewportGridService.subscribe(viewportGridService.EVENTS.GRID_STATE_CHANGED, read),
      viewportGridService.subscribe(viewportGridService.EVENTS.LAYOUT_CHANGED, read),
      hangingProtocolService.subscribe(hangingProtocolService.EVENTS.PROTOCOL_CHANGED, read),
    ];
    return () => subs.forEach(s => s.unsubscribe());
  }, [viewportGridService, hangingProtocolService]);

  if (!slots.length) return null;
  // Grid positions are fractions of the grid (0–1); some versions use percent.
  const pct = (v: number) => (v > 1 ? v : v * 100);
  return (
    <div className="lw-empty-slots" aria-hidden="false">
      {slots.map(s => (
        <div
          key={s.id}
          className="lw-empty-slot"
          data-cy="lw-empty-slot"
          style={{ left: `${pct(s.x)}%`, top: `${pct(s.y)}%`, width: `${pct(s.w)}%`, height: `${pct(s.h)}%` }}
        >
          <span>{s.label}</span>
        </div>
      ))}
    </div>
  );
}
