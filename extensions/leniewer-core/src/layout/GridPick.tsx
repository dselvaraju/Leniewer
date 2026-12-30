import React, { useState } from 'react';

const MAX = 4;

/** Panes up to 4 by 4: point at the size and press. */
export function GridPick({ onPick }: { onPick: (rows: number, cols: number, byKey: boolean) => void }) {
  const [at, setAt] = useState({ r: 0, c: 0 });
  return (
    <div className="lw-grid-pick" role="group" aria-label="Number of panes" onMouseLeave={() => setAt({ r: 0, c: 0 })}>
      {Array.from({ length: MAX * MAX }, (_, i) => {
        const r = Math.floor(i / MAX) + 1;
        const c = (i % MAX) + 1;
        return (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            role="menuitem"
            className="lw-grid-cell"
            data-menu-item
            data-cell
            data-on={r <= at.r && c <= at.c}
            data-cy={`lw-grid-${r}x${c}`}
            aria-label={`${r} by ${c}`}
            onMouseEnter={() => setAt({ r, c })}
            onFocus={() => setAt({ r, c })}
            onClick={e => onPick(r, c, e.detail === 0)}
          />
        );
      })}
      <div className="lw-grid-size">{at.r ? `${at.r} × ${at.c}` : 'Rows × columns'}</div>
    </div>
  );
}
