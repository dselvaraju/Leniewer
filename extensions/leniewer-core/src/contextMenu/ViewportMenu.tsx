import React from 'react';
import { lineHeight } from '../layout/screen';
import { useSystem, useToolbar } from '@ohif/core';
import { Icon } from '../ui';
import { keyOf, SHORT_LABELS } from '../toolbar/labels';
import { DOCK_SECTION } from '../toolbar/toolbarButtons';
import { windowPresets } from '../toolbar/presets';
import { focusPanes } from '../layout/focus';
import { useMenuKeys } from './useMenuKeys';
import { ViewportMenu as Menu, viewportMenuStore } from './viewportMenuStore';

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
 * All tools, one press further than the ring: the common tools, W/L presets
 * and view modes. Two columns, so that all of it fits a window 768 px high.
 */
export function ViewportMenu({ menu }: { menu: Menu }) {
  const { servicesManager, commandsManager, hotkeysManager } = useSystem() as any;
  const { toolbarService } = servicesManager.services;
  const { onInteraction } = useToolbar({ buttonSection: DOCK_SECTION });
  // Opened with the pointer, nothing is chosen yet, so a stray Enter runs nothing.
  const [focus, setFocus] = React.useState<number | null>(menu.by === 'key' ? 0 : null);
  const ref = React.useRef<HTMLDivElement>(null);
  const { modality, list } = React.useMemo(() => windowPresets({ servicesManager, commandsManager, hotkeysManager }), [servicesManager, commandsManager, hotkeysManager]);
  const presets = list.slice(0, 6);

  const entries: { label: string; items: Entry[] }[] = React.useMemo(() => {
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
  }, [presets.length, modality, toolbarService, hotkeysManager]);

  const flat = entries.flatMap(s => s.items);
  const left = entries.filter(s => !['Measure', 'Image'].includes(s.label));
  const inLeft = left.flatMap(s => s.items).length;

  const run = (e: Entry) => {
    if (e.kind === 'tool' && e.disabled) return;
    viewportMenuStore.close();
    focusPanes();
    if (e.kind === 'preset') e.apply();
    else onInteraction({ itemId: e.id, viewportId: menu.viewportId });
  };

  useMenuKeys(key => {
    const last = flat.length - 1;
    if (key === 'Home') setFocus(0);
    else if (key === 'End') setFocus(last);
    else if (key === 'ArrowDown') setFocus(f => (f === null || f === last ? 0 : f + 1));
    else if (key === 'ArrowUp') setFocus(f => f ? f - 1 : last);
    else if (key === 'ArrowLeft' || key === 'ArrowRight') setFocus(f => (f === null ? 0 : f < inLeft ? Math.min(f + inLeft, last) : Math.min(f - inLeft, inLeft - 1)));
  });
  React.useLayoutEffect(() => {
    (focus === null ? ref.current : ref.current?.querySelectorAll<HTMLElement>('[role=menuitem]')[focus])?.focus();
  }, [focus]);

  // Keep the menu on screen.
  const [pos, setPos] = React.useState({ left: 0, top: 0 });
  React.useLayoutEffect(() => {
    if (!ref.current) return;
    const h = ref.current.offsetHeight;
    // Open downward when it fits, else upward from the pointer, else clamp.
    const below = menu.y + h <= window.innerHeight - 4;
    const first = lineHeight() + 4;
    const above = menu.y - h >= first;
    const top = below ? menu.y : above ? menu.y - h : Math.max(first, window.innerHeight - h - 4);
    setPos({ left: Math.max(4, Math.min(menu.x, window.innerWidth - MENU_W - 4)), top });
  }, [menu, entries.length]);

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
            tabIndex={-1}
            aria-disabled={disabled}
            aria-description={e.kind === 'tool' ? e.reason : undefined}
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
      aria-label="All tools"
      data-cy="leniewer-viewport-menu"
      tabIndex={-1}
      className="lw-menu lw-vmenu"
      style={{ left: pos.left, top: pos.top, width: `min(${MENU_W}px, calc(100vw - 8px))` }}
    >
      <div>{left.map(section)}</div>
      <div>{entries.filter(s => !left.includes(s)).map(section)}</div>
    </div>
  );
}
