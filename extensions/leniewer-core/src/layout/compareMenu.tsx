import React from 'react';
import { currentPrior } from './currentPrior';
import { scrollTogether } from '../scroll/follower';
import { PLANES_ON, switchWords } from '../scroll/words';
import { keyOf } from '../toolbar/labels';
import { LAYOUTS } from '../toolbar/presets';
import type { Tool } from '../toolbar/useTools';
import type { DockEntry, DockSectionOfMenu } from './DockMenu';
import { GridPick } from './GridPick';

/** A tool as a line of a menu. */
export const toolEntry = (t: Tool | undefined, hotkeysManager: any): DockEntry[] =>
  t ? [{ id: t.id, label: t.label, icon: t.icon, hint: keyOf(hotkeysManager, t.id), on: t.on, isSwitch: t.isSwitch, off: t.off, run: t.press }] : [];

/** The switch says what is true now, not only that it is on. */
function scrollEntries(servicesManager: any, commandsManager: any, hotkeysManager: any): DockEntry[] {
  const on = scrollTogether.on();
  const planes = scrollTogether.isPlanes();
  const active = servicesManager.services.viewportGridService.getActiveViewportId();
  const line = (id: string, label: string, isOn: boolean, command: string): DockEntry => ({ id, label, icon: 'link', hint: keyOf(hotkeysManager, id), on: isOn, isSwitch: true, off: planes ? PLANES_ON : undefined, run: () => commandsManager.run(command) });
  return [
    line('leniewer.scrollTogether', switchWords(on, scrollTogether.says(), scrollTogether.panes()), on && !planes, 'leniewerScrollTogether'),
    ...(on && !planes && scrollTogether.saysOf(active) ? [line('leniewer.scrollAlone', 'This pane scrolls alone', scrollTogether.isAlone(active), 'leniewerScrollAlone')] : []),
    ...(on && !planes
      ? [
          { id: 'leniewer.matchSlices', label: scrollTogether.matched() ? 'Match again' : 'Match slices', hint: keyOf(hotkeysManager, 'leniewer.matchSlices'), run: () => scrollTogether.openMatching() },
          ...(scrollTogether.matched() ? [{ id: 'leniewer.forgetMatch', label: 'Forget the match', run: () => scrollTogether.forget() }] : []),
        ]
      : []),
  ];
}

/** How the panes are laid out: the Compare menu of the dock and of the tool ring. */
export function compareSections({ servicesManager, commandsManager, hotkeysManager }: any, close: (toPane: boolean) => void): DockSectionOfMenu[] {
  const layout = (numRows: number, numCols: number) => commandsManager.run('setViewportGridLayout', { numRows, numCols });
  const { protocol, stage } = servicesManager.services.hangingProtocolService.getActiveProtocol?.() ?? {};
  const stages = protocol?.stages?.length > 1;
  const step = (id: string, label: string, icon: string) => ({ id, label, icon, hint: keyOf(hotkeysManager, id), run: () => commandsManager.run(id) });
  const beside = currentPrior(servicesManager.services);
  return [
    { entries: [{ id: 'leniewer.currentPrior', label: 'Current beside prior', icon: 'prior', hint: beside.hint, on: beside.on, isSwitch: true, off: beside.off, run: () => commandsManager.run('leniewerCurrentPrior') }] },
    {
      before: <GridPick onPick={(r, c, byKey) => (layout(r, c), close(byKey))} />,
      entries: LAYOUTS.map(l => ({ id: `lw-layout-${l.rows}x${l.cols}`, label: l.name, hint: `${l.rows} × ${l.cols}`, run: () => layout(l.rows, l.cols) })),
    },
    ...(stages
      ? [{ title: `Arrangement: ${stage?.name ?? 'as hung'}`, entries: [step('nextStage', 'Next arrangement', 'chevron-right'), step('previousStage', 'Previous arrangement', 'chevron-left')] }]
      : []),
    { title: scrollTogether.on() && scrollTogether.matched() ? `Matched: ${scrollTogether.matched()}` : undefined, entries: scrollEntries(servicesManager, commandsManager, hotkeysManager) },
  ];
}
