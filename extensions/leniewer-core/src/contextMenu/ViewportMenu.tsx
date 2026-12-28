import React from 'react';
import { useSystem, useToolbar } from '@ohif/core';
import { Icon } from '../ui';
import { SHORT_LABELS, SHORTCUTS } from '../toolbar/labels';
import { viewportMenuStore, ViewportMenuState } from './viewportMenuStore';

/** What the right-click menu offers, in reading order. Ids are toolbar button ids. */
const SECTIONS: { label: string; items: string[] }[] = [
  { label: 'Tools', items: ['WindowLevel', 'Zoom', 'Pan', 'StackScroll'] },
  {
    label: 'Measure',
    items: ['Length', 'Bidirectional', 'Angle', 'EllipticalROI', 'Probe', 'ArrowAnnotate'],
  },
  { label: 'Image', items: ['invert', 'flipHorizontal', 'rotate-right', 'Reset'] },
  { label: 'Views', items: ['leniewer.mpr', 'leniewer.3d', 'leniewer.mip', 'leniewer.fusion'] },
];

type Entry =
  | { kind: 'tool'; id: string; label: string; icon: string; shortcut?: string; active: boolean; disabled: boolean; reason?: string }
  | { kind: 'preset'; id: string; label: string; detail: string; index: number; modality: string };

const MENU_W = 248;

function usePresets(viewportId?: string) {
  const { servicesManager } = useSystem();
  const { customizationService, viewportGridService, displaySetService } = servicesManager.services;
  if (!viewportId) return { modality: 'CT', list: [] };
  const presets = customizationService.getCustomization('cornerstone.windowLevelPresets') ?? {};
  const uid = viewportGridService.getDisplaySetsUIDsForViewport(viewportId)?.[0];
  const modality = (uid && displaySetService.getDisplaySetByUID(uid)?.Modality) || 'CT';
  return { modality, list: (presets[modality] ?? []).slice(0, 6) };
}

/**
 * Right-click tool menu on the image, like commercial viewers: the common
 * tools, W/L presets and view modes at the pointer, keyboard navigable.
 */
export function ViewportMenu() {
  const { servicesManager, commandsManager } = useSystem();
  const { toolbarService } = servicesManager.services;
  const { onInteraction } = useToolbar({ buttonSection: 'leniewer.navigate' });
  const [state, setState] = React.useState<ViewportMenuState>(viewportMenuStore.get());
  const [focus, setFocus] = React.useState(0);
  const ref = React.useRef<HTMLDivElement>(null);
  const { modality, list: presets } = usePresets(state?.viewportId);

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
            shortcut: SHORTCUTS[id],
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
            items: presets.map((p, i) => ({
              kind: 'preset' as const,
              id: `preset-${p.id}`,
              label: p.description,
              detail: `W ${p.window} / L ${p.level}`,
              index: i,
              modality,
            })),
          },
        ]
      : [];
    // Presets sit right after the basic tools: W/L is the most-used action.
    return [toolSections[0], ...presetSection, ...toolSections.slice(1)].filter(Boolean);
  }, [state, presets, modality, toolbarService]);

  const flat = entries.flatMap(s => s.items);

  const run = React.useCallback(
    (e: Entry) => {
      viewportMenuStore.close();
      if (e.kind === 'preset') {
        commandsManager.run('setWindowLevelPreset', { presetName: e.modality, presetIndex: e.index });
        return;
      }
      if (e.disabled) return;
      onInteraction({ itemId: e.id, viewportId: state?.viewportId });
    },
    [commandsManager, onInteraction, state]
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
    window.addEventListener('wheel', close, { passive: true });
    return () => {
      window.removeEventListener('mousedown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('wheel', close);
    };
  }, [state, flat, focus, run]);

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
  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Viewport tools"
      data-cy="leniewer-viewport-menu"
      onContextMenu={e => e.preventDefault()}
      className="lw-menu fixed z-[1000] overflow-hidden"
      style={{ left: pos.left, top: pos.top, width: MENU_W }}
    >
      {entries.map((sec, si) => (
        <div key={sec.label} className={si ? 'border-border mt-1 border-t pt-1' : ''}>
          <div className="lw-menu-label">
            {sec.label}
          </div>
          {sec.items.map(e => {
            i += 1;
            const idx = i;
            const focused = idx === focus;
            const disabled = e.kind === 'tool' && e.disabled;
            const active = e.kind === 'tool' && e.active;
            return (
              <button
                key={e.id}
                type="button"
                role="menuitem"
                data-cy={`menu-${e.id}`}
                aria-disabled={disabled}
                title={e.kind === 'tool' ? e.reason : undefined}
                onMouseEnter={() => setFocus(idx)}
                onClick={() => run(e)}
                className={[
                  'flex h-[30px] w-full items-center gap-2 rounded-md px-2.5 text-left text-[13px]',
                  // Enabled items use full text colour; only disabled ones are dimmed.
                  disabled ? 'text-muted-foreground cursor-not-allowed opacity-40' : 'text-foreground',
                  focused && !disabled ? 'bg-accent' : '',
                ].join(' ')}
              >
                <span className="flex w-4 justify-center">
                  {e.kind === 'tool' ? (
                    <Icon name={e.icon} size={16} className={active ? 'text-primary' : ''} />
                  ) : (
                    <span className="lw-mono text-muted-foreground text-[11px]">{e.index + 1}</span>
                  )}
                </span>
                <span className={`flex-1 truncate ${active ? 'text-primary' : ''}`}>{e.label}</span>
                <span className="lw-mono text-muted-foreground text-[11px]">
                  {e.kind === 'tool' ? e.shortcut ?? '' : e.detail}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
