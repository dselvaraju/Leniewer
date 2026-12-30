import React, { useRef, useState } from 'react';
import { clamp } from './screenMath';

/** The edge of a column: drag it, or use the arrow keys; a press without moving switches it. */
export function Grip({
  width,
  min,
  max,
  side,
  label,
  onChange,
  onPress,
  cy,
}: {
  width: number;
  min: number;
  max: number;
  side: 'left' | 'right';
  label: string;
  onChange: (w: number, byKey?: boolean) => void;
  onPress?: () => void;
  cy?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; w: number; moved: boolean } | null>(null);
  return (
    <div
      className="lw-grip"
      data-side={side}
      data-cy={cy}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      tabIndex={0}
      data-dragging={dragging}
      onPointerDown={e => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, w: width, moved: false };
        setDragging(true);
      }}
      onPointerMove={e => {
        const s = start.current;
        if (!s) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 3) s.moved = true;
        if (s.moved) onChange(clamp(s.w + (side === 'left' ? dx : -dx), min, max));
      }}
      onPointerUp={() => {
        if (start.current && !start.current.moved) onPress?.();
        start.current = null;
        setDragging(false);
      }}
      onKeyDown={e => {
        const step = e.shiftKey ? 40 : 10;
        const way = { ArrowRight: side === 'left' ? 1 : -1, ArrowLeft: side === 'left' ? -1 : 1 }[e.key];
        if (way) onChange(clamp(width + way * step, min, max), true);
        else if (e.key === 'Enter' || e.key === ' ') onPress?.();
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
    />
  );
}
