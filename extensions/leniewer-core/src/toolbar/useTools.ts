import { useEffect, useState, useSyncExternalStore } from 'react';
import { useSystem, useToolbar } from '@ohif/core';
import { Enums } from '@cornerstonejs/core';
import { NOT_FOR_THIS_ITEM, toolApplies, useNonImageActive } from '../nonImage/active';
import { prefs } from '../settings/prefs';
import { SHORT_LABELS } from './labels';
import { DOCK_SECTION } from './toolbarButtons';

export type Tool = { id: string; label: string; icon: string; tooltip: string; on: boolean; isSwitch: boolean; off?: string; press: () => void };

const SWITCHES = new Set(['invert', 'Crosshairs', 'leniewer.mpr', 'leniewer.mip', 'ReferenceLines', 'leniewer.fusion', 'ImageSliceSync', 'ImageOverlayViewer', 'flipHorizontal', 'Cine']);

/** What the picture itself says about being turned over or inverted. The engine never takes such a mark back. */
const TURNED: Record<string, (viewport: any) => boolean> = {
  flipHorizontal: v => !!v.getCamera?.().flipHorizontal,
  invert: v => !!v.getProperties?.().invert,
};

/** Which of them are on in the active pane, followed as it is drawn. */
function useTurned({ services }: any): string[] {
  const { cornerstoneViewportService, viewportGridService } = services;
  const read = () => {
    const viewport = cornerstoneViewportService.getCornerstoneViewport(viewportGridService.getActiveViewportId());
    try {
      return viewport ? Object.keys(TURNED).filter(id => TURNED[id](viewport)).join() : '';
    } catch {
      return ''; // no picture yet
    }
  };
  const [, redraw] = useState('');
  useEffect(() => {
    const on = () => redraw(read());
    const { IMAGE_RENDERED } = Enums.Events;
    document.addEventListener(IMAGE_RENDERED, on, true);
    return () => document.removeEventListener(IMAGE_RENDERED, on, true);
  }, [services]); // eslint-disable-line react-hooks/exhaustive-deps
  return read().split(',');
}

/** Every tool of the dock as it is now: on, off, and why. */
export function useTools(): Map<string, Tool> {
  const { servicesManager } = useSystem();
  const { toolbarButtons, onInteraction } = useToolbar({ buttonSection: DOCK_SECTION });
  const nonImage = useNonImageActive(servicesManager);
  const turned = useTurned(servicesManager);
  const { cornerText } = useSyncExternalStore(prefs.subscribe as any, prefs.get);
  return new Map(
    toolbarButtons.filter(Boolean).map(({ id, componentProps: p }: any) => {
      const applies = toolApplies(id, nonImage);
      const toggled = applies && (id in TURNED ? turned.includes(id) : !!p.isToggled || (typeof p.className === 'string' && p.className.includes('!text-primary')));
      const label = id === 'leniewer.cornerText' && !cornerText ? 'Show corner text' : (SHORT_LABELS[id] ?? p.label ?? id);
      const tool: Tool = {
        id,
        label,
        icon: p.icon,
        tooltip: p.tooltip || p.label,
        on: applies && (!!p.isActive || toggled),
        isSwitch: toggled || SWITCHES.has(id),
        off: !applies ? NOT_FOR_THIS_ITEM : p.disabled ? p.disabledText || 'Not available here' : undefined,
        press: () => onInteraction({ itemId: id, commands: p.commands }),
      };
      return [id, tool] as const;
    })
  );
}
