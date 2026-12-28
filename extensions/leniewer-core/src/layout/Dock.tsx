import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useSystem, useToolbar } from '@ohif/core';
import { Enums } from '@cornerstonejs/core';
import { NOT_FOR_THIS_ITEM, toolApplies, useNonImageActive } from '../nonImage/active';
import { SettingsMenu } from '../settings/SettingsMenu';
import { prefs } from '../settings/prefs';
import { keyOf, SHORT_LABELS } from '../toolbar/labels';
import { LAYOUTS, windowPresets } from '../toolbar/presets';
import { DOCK_GROUPS, DOCK_SECTION, DockGroup } from '../toolbar/toolbarButtons';
import { Icon, LookSwitch, Tip } from '../ui';
import { DockEntry, DockMenu, DockSectionOfMenu } from './DockMenu';
import { focusPanes, keepFromImage } from './focus';
import { GridPick } from './GridPick';

type Tool = { id: string; label: string; icon: string; tooltip: string; on: boolean; isSwitch: boolean; off?: string; press: () => void };

/** The tool last used in each group, for as long as the viewer is open. */
const lastUsed = new Map<string, string>();
/** On at the start and seldom touched: they do not light up their group. */
const QUIET = new Set(['Cine', 'ReferenceLines', 'ImageOverlayViewer', 'leniewer.cornerText']);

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
function useTools(): Map<string, Tool> {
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
const SWITCHES = new Set(['invert', 'Crosshairs', 'leniewer.mpr', 'leniewer.mip', 'ReferenceLines', 'leniewer.fusion', 'ImageSliceSync', 'ImageOverlayViewer', 'flipHorizontal', 'Cine']);

/** Groups that do not fit go into More, from the right; More itself always stays. */
export function dockFold(width: number, groups: number): number {
  const GROUP = 56;
  const REST = 204; // Find, look, menu, lines and edges
  return Math.max(0, Math.min(groups - 1, Math.ceil((groups * GROUP + REST - width) / GROUP)));
}

/**
 * The one tool band: nine groups, Find a tool, the look and the menu. A press
 * on Window, Measure, Region or Mark takes up the tool last used there and
 * opens its menu; the next press on the image closes it and draws.
 */
export function Dock({ panels }: { panels?: React.ReactNode }) {
  const { servicesManager, commandsManager, hotkeysManager } = useSystem() as any;
  const { hangingProtocolService } = servicesManager.services;
  const keep = keepFromImage(hotkeysManager);
  const tools = useTools();
  const nonImage = useNonImageActive(servicesManager);
  const [open, setOpen] = useState<{ id: string; byKey: boolean } | null>(null);
  const [stop, setStop] = useState('window');
  const ref = useRef<HTMLDivElement>(null);
  const button = (id: string) => ref.current?.querySelector<HTMLElement>(`[data-dock="${id}"]`) ?? null;

  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const on = () => setWidth(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const fold = width >= 1024 ? 0 : dockFold(width - 16 - (panels ? 104 : 0), DOCK_GROUPS.length);
  const more = DOCK_GROUPS[DOCK_GROUPS.length - 1];
  const shown = [...DOCK_GROUPS.slice(0, DOCK_GROUPS.length - 1 - fold), more];
  const folded = DOCK_GROUPS.slice(DOCK_GROUPS.length - 1 - fold, DOCK_GROUPS.length - 1);

  // Whatever takes up a tool (a key, the right-click list, Find), its group remembers it.
  DOCK_GROUPS.forEach(g => {
    const used = g.first && g.tools.find(id => tools.get(id)?.on && !tools.get(id)!.isSwitch);
    if (used) lastUsed.set(g.id, used);
  });

  const close = useCallback((toPane = false) => {
    setOpen(null);
    if (toPane) focusPanes();
  }, []);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close();
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      close(true);
    };
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', esc, true);
    return () => {
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('keydown', esc, true);
    };
  }, [open, close]);

  const press = (g: DockGroup, byKey: boolean) => {
    if (g.direct) {
      const tool = tools.get(g.tools[0]);
      close();
      if (tool && !tool.off) tool.press();
      return;
    }
    if (open?.id === g.id && !byKey) return close();
    const tool = g.first ? tools.get(lastUsed.get(g.id) ?? g.first) : undefined;
    if (tool && !tool.off && !tool.on) tool.press();
    setOpen({ id: g.id, byKey });
  };

  const entry = (id: string): DockEntry[] => {
    const t = tools.get(id);
    return t ? [{ id, label: t.label, icon: t.icon, hint: keyOf(hotkeysManager, id), on: t.on, isSwitch: t.isSwitch, off: t.off, run: t.press }] : [];
  };

  const sectionsOf = (g: DockGroup): DockSectionOfMenu[] => {
    const own = g.tools.flatMap(entry);
    if (g.id === 'window') {
      const { modality, list } = nonImage ? { modality: '', list: [] } : windowPresets({ servicesManager, commandsManager, hotkeysManager });
      return [
        { entries: own },
        ...(list.length
          ? [{ title: `${modality} presets`, entries: list.map(p => ({ id: p.id, label: p.name, hint: [p.detail, p.key].filter(Boolean).join('   '), run: p.apply })) }]
          : []),
      ];
    }
    if (g.id === 'compare') {
      const layout = (numRows: number, numCols: number) => commandsManager.run('setViewportGridLayout', { numRows, numCols });
      const { protocol, stage } = hangingProtocolService.getActiveProtocol?.() ?? {};
      const stages = protocol?.stages?.length > 1;
      return [
        { before: <GridPick onPick={(r, c, byKey) => (layout(r, c), close(byKey))} />, entries: LAYOUTS.map(l => ({ id: `lw-layout-${l.rows}x${l.cols}`, label: l.name, hint: `${l.rows} × ${l.cols}`, run: () => layout(l.rows, l.cols) })) },
        ...(stages
          ? [
              {
                title: `Arrangement: ${stage?.name ?? 'as hung'}`,
                entries: [
                  { id: 'nextStage', label: 'Next arrangement', icon: 'chevron-right', hint: keyOf(hotkeysManager, 'nextStage'), run: () => commandsManager.run('nextStage') },
                  { id: 'previousStage', label: 'Previous arrangement', icon: 'chevron-left', hint: keyOf(hotkeysManager, 'previousStage'), run: () => commandsManager.run('previousStage') },
                ],
              },
            ]
          : []),
        { entries: own },
      ];
    }
    if (g.id === 'more') {
      const groups = folded.map(f => {
        const only = f.direct ? tools.get(f.tools[0]) : undefined;
        return { id: `lw-dock-${f.id}`, label: f.label, icon: f.icon, hint: f.direct ? '' : '›', on: only?.on, off: only?.off, stays: !f.direct, run: () => press(f, !!open?.byKey) };
      });
      const columns = width < 480 ? 1 : 2;
      return [...(groups.length ? [{ entries: groups, columns }] : []), { entries: own, columns }];
    }
    return [{ entries: own }];
  };

  const opened = open && DOCK_GROUPS.find(g => g.id === open.id);
  const stops = [...(panels ? ['series', 'findings'] : []), ...shown.map(g => g.id), 'find', 'look', 'menu'];
  const tabStop = (id: string) => ({ 'data-dock': id, tabIndex: stop === id || (!stops.includes(stop) && id === stops[0]) ? 0 : -1, onFocus: () => setStop(id) });

  return (
    <div
      ref={ref}
      className="lw-dock"
      role="toolbar"
      aria-label="Tools"
      data-cy="leniewer-tool-palette"
      data-region="dock"
      // A press with the mouse leaves the keyboard with the image.
      onMouseDown={e => ref.current?.contains(e.target as Node) && e.preventDefault()}
      onKeyPress={keep}
      onKeyDown={e => {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
        const id = (e.target as HTMLElement).closest<HTMLElement>('[data-dock]')?.dataset.dock;
        if (!id) return;
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (step) button(stops[(stops.indexOf(id) + step + stops.length) % stops.length])?.focus();
        else if (e.key === 'Home') button(stops[0])?.focus();
        else if (e.key === 'End') button(stops[stops.length - 1])?.focus();
        else if (e.key === 'Escape') focusPanes();
        else if (e.key === 'ArrowUp') {
          const g = DOCK_GROUPS.find(x => x.id === id);
          if (g) press(g, true);
          else if (id === 'menu') button(id)?.click();
        } else {
          // Enter and Space press the button; no other key reaches the image from here.
          keep(e);
          return;
        }
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {panels}
      {shown.map(g => {
        const using = g.tools.map(id => tools.get(id)).find(t => t?.on && !QUIET.has(t.id));
        const tool = using && !using.isSwitch && !g.direct ? using : undefined;
        const alone = g.direct ? tools.get(g.tools[0]) : undefined;
        const off = alone?.off ?? (nonImage && !['compare', 'more'].includes(g.id) ? NOT_FOR_THIS_ITEM : undefined);
        const label = tool?.label ?? g.label;
        const key = alone ? keyOf(hotkeysManager, alone.id) : tool ? keyOf(hotkeysManager, tool.id) : '';
        return (
          <React.Fragment key={g.id}>
            {g.id === 'planes' && <span className="lw-dock-line" />}
            <Tip side="top" content={open ? null : <span className="lw-tip-line">{off ?? alone?.tooltip ?? (tool ? `${g.label}: ${tool.label}` : g.label)}{key && !off && <kbd className="lw-kbd">{key}</kbd>}</span>}>
              <button
                type="button"
                className="lw-dock-btn"
                data-cy={g.direct ? g.tools[0] : `lw-dock-${g.id}`}
                data-tool={tool?.id ?? alone?.id}
                data-active={!!using}
                aria-pressed={g.direct ? !!alone?.on : undefined}
                aria-haspopup={g.direct ? undefined : 'menu'}
                aria-expanded={g.direct ? undefined : open?.id === g.id}
                aria-label={tool ? `${g.label}: ${tool.label}` : g.label}
                aria-disabled={!!off}
                aria-description={off}
                onClick={e => !off && press(g, e.detail === 0)}
                {...tabStop(g.id)}
              >
                <Icon name={tool?.icon ?? g.icon} size={19} />
                <span className="lw-dock-name">{label}</span>
              </button>
            </Tip>
          </React.Fragment>
        );
      })}
      <span className="lw-dock-line" />
      <Tip side="top" content={<span className="lw-tip-line">Find any tool, preset or setting<kbd className="lw-kbd">Ctrl K</kbd></span>}>
        <button
          type="button"
          className="lw-dock-find"
          data-cy="lw-open-command-palette"
          aria-label="Find a tool"
          aria-keyshortcuts="Control+K"
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
          {...tabStop('find')}
        >
          <Icon name="search" size={18} />
          <span className="lw-dock-name">
            Find<span className="lw-dock-long"> a tool</span>
          </span>
          <small>Ctrl K</small>
        </button>
      </Tip>
      <LookSwitch side="top" className="lw-dock-small" {...tabStop('look')} />
      <SettingsMenu className="lw-dock-small" side="top" {...tabStop('menu')} />
      {opened && (
        <DockMenu
          key={opened.id}
          id={opened.id}
          label={opened.label}
          anchor={button(shown.includes(opened) ? opened.id : 'more')}
          sections={sectionsOf(opened)}
          byKey={open!.byKey}
          onClose={close}
        />
      )}
    </div>
  );
}
