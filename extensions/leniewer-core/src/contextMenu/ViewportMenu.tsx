import React from 'react';
import { useSystem, useToolbar } from '@ohif/core';
import { Icon } from '../ui';
import { keyOf, SHORT_LABELS } from '../toolbar/labels';
import { DOCK_SECTION } from '../toolbar/toolbarButtons';
import { windowPresets } from '../toolbar/presets';
import { viewportMenuStore, ViewportMenuState } from './viewportMenuStore';

/** What the right-click menu offers, in reading order. Ids are toolbar button ids. */
const SECTIONS: { label: string; items: string[] }[] = [
  { label: 'Tools', items: ['WindowLevel', 'Zoom', 'Pan', 'StackScroll'] },
  {
    label: 'Measure',
    items: ['Length', 'Bidirectional', 'Angle', 'EllipticalROI', 'Probe', 'ArrowAnnotate'],
  },
  { label: 'Image', items: ['invert', 'flipHorizontal', 'rotate-right', 'Reset', 'leniewer.undo', 'leniewer.redo'] },
  { label: 'Views', items: ['leniewer.mpr', 'leniewer.3d', 'leniewer.mip', 'leniewer.fusion'] },
];

type Entry =
  | { kind: 'tool'; id: string; label: string; icon: string; shortcut?: string; active: boolean; disabled: boolean; reason?: string }
  | { kind: 'preset'; id: string; label: string; detail: string; shortcut: string; apply: () => void };

const MENU_W = 484;

/**
 * Right-click tool menu on the image, like commercial viewers: the common
 * tools, W/L presets and view modes at the pointer, keyboard navigable. Two
 * columns, so that all of it fits a window 768 px high.
 */
export function ViewportMenu() {
  const { servicesManager, commandsManager, hotkeysManager } = useSystem() as any;
  const { toolbarService } = servicesManager.services;
  const { onInteraction } = useToolbar({ buttonSection: DOCK_SECTION });
  const [state, setState] = React.useState<ViewportMenuState>(viewportMenuStore.get());
  const [focus, setFocus] = React.useState(0);
  const ref = React.useRef<HTMLDivElement>(null);
  // The menu makes the pane under it the active one before it opens.
  const { modality, list } = React.useMemo(() => windowPresets({ servicesManager, commandsManager, hotkeysManager }), [state, servicesManager, commandsManager, hotkeysManager]);
  const presets = list.slice(0, 6);

  React.useEffect(() => viewportMenuStore.subscribe(s => (setState(s), setFocus(0))), []);

  const entries: { label: string; items: Entry[] }[] = React.useMemo(() => {
    if (!state) return [];
    const toolSections = SECTIONS.map(sec => ({
      label: sec.label,
      items: sec.items
        .map(id => {
          const btn = toolbarService.getButtonProps?.(id);
          if (!btn) return null;
          return {
            kind: 'tool' as const,
            id,
            label: SHORT_LABELS[id] ?? btn.label ?? id,
            icon: btn.icon,
            shortcut: keyOf(hotkeysManager, id),
            active: !!btn.isActive,
            disabled: !!btn.disabled,
            reason: btn.disabled ? btn.disabledText : undefined,
          };
        })
        .filter(Boolean) as Entry[],
    })).filter(sec => sec.items.length);
    const presetSection = presets.length
      ? [
          {
            label: `${modality} presets`,
            items: presets.map(p => ({ kind: 'preset' as const, id: p.id, label: p.name, detail: p.detail, shortcut: p.key, apply: p.apply })),
          },
        ]
      : [];
    // Presets sit right after the basic tools: W/L is the most-used action.
    const [tools, measure, image, views] = toolSections;
    return [tools, ...presetSection, views, measure, image].filter(Boolean);
  }, [state, presets.length, modality, toolbarService, hotkeysManager]);

  const flat = entries.flatMap(s => s.items);
  const left = entries.filter(s => !['Measure', 'Image'].includes(s.label));
  const inLeft = left.flatMap(s => s.items).length;

  const run = React.useCallback(
    (e: Entry) => {
      viewportMenuStore.close();
      if (e.kind === 'preset') {
        e.apply();
        return;
      }
      if (e.disabled) return;
      onInteraction({ itemId: e.id, viewportId: state?.viewportId });
    },
    [onInteraction, state]
  );

  // Close on outside click, Escape, scroll or resize; arrows and Enter navigate.
  React.useEffect(() => {
    if (!state) return;
    const onDown = (ev: MouseEvent) => {
      if (ref.current && !ref.current.contains(ev.target as Node)) viewportMenuStore.close();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        viewportMenuStore.close();
      } else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        ev.stopPropagation();
        const d = ev.key === 'ArrowDown' ? 1 : -1;
        setFocus(f => (f + d + flat.length) % flat.length);
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        ev.stopPropagation();
        setFocus(f => (f < inLeft ? Math.min(f + inLeft, flat.length - 1) : Math.min(f - inLeft, inLeft - 1)));
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        ev.stopPropagation();
        const e = flat[focus];
        if (e) run(e);
      }
    };
    const close = () => viewportMenuStore.close();
    window.addEventListener('mousedown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', close);
    const onWheel = (ev: WheelEvent) => !ref.current?.contains(ev.target as Node) && close();
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      window.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('wheel', onWheel);
    };
  }, [state, flat, inLeft, focus, run]);

  // Keep the menu on screen.
  const [pos, setPos] = React.useState({ left: 0, top: 0 });
  React.useLayoutEffect(() => {
    if (!state || !ref.current) return;
    const h = ref.current.offsetHeight;
    // Open downward when it fits, else upward from the pointer, else clamp.
    const below = state.y + h <= window.innerHeight - 4;
    const above = state.y - h >= 4;
    const top = below ? state.y : above ? state.y - h : Math.max(4, window.innerHeight - h - 4);
    setPos({ left: Math.max(4, Math.min(state.x, window.innerWidth - MENU_W - 4)), top });
  }, [state, entries.length]);

  if (!state) return null;

  let i = -1;
  const section = (sec: { label: string; items: Entry[] }) => (
    <div key={sec.label} className="lw-vmenu-part" role="group" aria-label={sec.label}>
      <div className="lw-menu-label">{sec.label}</div>
      {sec.items.map(e => {
        i += 1;
        const idx = i;
        const disabled = e.kind === 'tool' && e.disabled;
        return (
          <button
            key={e.id}
            type="button"
            role="menuitem"
            data-cy={`menu-${e.id}`}
            aria-disabled={disabled}
            data-focused={idx === focus}
            data-active={e.kind === 'tool' && e.active}
            title={e.kind === 'tool' ? e.reason : undefined}
            onMouseEnter={() => setFocus(idx)}
            onClick={() => run(e)}
            className="lw-vmenu-item"
          >
            <span className="lw-vmenu-icon">{e.kind === 'tool' && <Icon name={e.icon} size={16} />}</span>
            <span className="lw-truncate">{e.label}</span>
            <span className="lw-vmenu-hint">{e.kind === 'preset' && <span>{e.detail}</span>}{e.shortcut && <kbd>{e.shortcut}</kbd>}</span>
          </button>
        );
      })}
    </div>
  );
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Viewport tools"
      data-cy="leniewer-viewport-menu"
      onContextMenu={e => e.preventDefault()}
      className="lw-menu lw-vmenu"
      style={{ left: pos.left, top: pos.top, width: `min(${MENU_W}px, calc(100vw - 8px))` }}
    >
      <div>{left.map(section)}</div>
      <div>{entries.filter(s => !left.includes(s)).map(section)}</div>
    </div>
  );
}
