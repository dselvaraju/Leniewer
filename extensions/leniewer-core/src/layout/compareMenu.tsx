import React from 'react';
import { keyOf } from '../toolbar/labels';
import { LAYOUTS } from '../toolbar/presets';
import type { Tool } from '../toolbar/useTools';
import type { DockEntry, DockSectionOfMenu } from './DockMenu';
import { GridPick } from './GridPick';

/** A tool as a line of a menu. */
export const toolEntry = (t: Tool | undefined, hotkeysManager: any): DockEntry[] =>
  t ? [{ id: t.id, label: t.label, icon: t.icon, hint: keyOf(hotkeysManager, t.id), on: t.on, isSwitch: t.isSwitch, off: t.off, run: t.press }] : [];

/** How the panes are laid out: the Compare menu of the dock and of the tool ring. */
export function compareSections({ servicesManager, commandsManager, hotkeysManager }: any, own: DockEntry[], close: (toPane: boolean) => void): DockSectionOfMenu[] {
  const layout = (numRows: number, numCols: number) => commandsManager.run('setViewportGridLayout', { numRows, numCols });
  const { protocol, stage } = servicesManager.services.hangingProtocolService.getActiveProtocol?.() ?? {};
  const stages = protocol?.stages?.length > 1;
  const step = (id: string, label: string, icon: string) => ({ id, label, icon, hint: keyOf(hotkeysManager, id), run: () => commandsManager.run(id) });
  return [
    {
      before: <GridPick onPick={(r, c, byKey) => (layout(r, c), close(byKey))} />,
      entries: LAYOUTS.map(l => ({ id: `lw-layout-${l.rows}x${l.cols}`, label: l.name, hint: `${l.rows} × ${l.cols}`, run: () => layout(l.rows, l.cols) })),
    },
    ...(stages
      ? [{ title: `Arrangement: ${stage?.name ?? 'as hung'}`, entries: [step('nextStage', 'Next arrangement', 'chevron-right'), step('previousStage', 'Previous arrangement', 'chevron-left')] }]
      : []),
    { entries: own },
  ];
}
