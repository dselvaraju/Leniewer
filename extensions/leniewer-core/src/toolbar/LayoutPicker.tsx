import React, { useState } from 'react';
import { useSystem } from '@ohif/core';
import { Icon, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Tip } from '../ui';

const MAX = 4;
const COMMON: { rows: number; cols: number; label: string }[] = [
  { rows: 1, cols: 1, label: 'Single' },
  { rows: 1, cols: 2, label: 'Side by side' },
  { rows: 2, cols: 1, label: 'Stacked' },
  { rows: 2, cols: 2, label: 'Four up' },
];

/**
 * Viewport layout (Darkroom): hover the grid to size it, click to apply, or
 * pick a common layout by name. Replaces the engine's layout selector.
 */
export function LayoutPicker() {
  const { commandsManager } = useSystem();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const apply = (numRows: number, numCols: number) =>
    commandsManager.run('setViewportGridLayout', { numRows, numCols });

  return (
    <Menu open={open} onOpenChange={setOpen}>
      <Tip content="Viewport layout">
        <MenuTrigger asChild>
          <button type="button" className="lw-tool" data-cy="Layout" data-tool="Layout" aria-label="Layout">
            <Icon name="layout" />
            <span className="lw-tool-label">Layout</span>
          </button>
        </MenuTrigger>
      </Tip>
      <MenuContent data-cy="lw-layout-menu">
        <MenuLabel>Grid</MenuLabel>
        <div className="lw-grid-pick" onMouseLeave={() => setHover({ r: 0, c: 0 })} role="grid" aria-label="Viewport grid">
          {Array.from({ length: MAX * MAX }, (_, i) => {
            const r = Math.floor(i / MAX) + 1;
            const c = (i % MAX) + 1;
            return (
              <button
                key={i}
                type="button"
                className="lw-grid-cell"
                data-on={r <= hover.r && c <= hover.c}
                data-cy={`lw-grid-${r}x${c}`}
                aria-label={`${r} by ${c}`}
                onMouseEnter={() => setHover({ r, c })}
                onFocus={() => setHover({ r, c })}
                onClick={() => {
                  apply(r, c);
                  setOpen(false);
                }}
              />
            );
          })}
        </div>
        <div className="lw-grid-size">{hover.r ? `${hover.r} × ${hover.c}` : ' '}</div>
        <MenuSeparator />
        {COMMON.map(l => (
          <MenuItem key={l.label} onSelect={() => apply(l.rows, l.cols)} hint={`${l.rows}×${l.cols}`} data-cy={`lw-layout-${l.rows}x${l.cols}`}>
            {l.label}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
