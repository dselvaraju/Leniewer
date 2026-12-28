import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, Icon, THEME_LABELS, THEME_NAMES, setLeniewerTheme } from '../ui';
import { leniewerToolbarSections } from '../toolbar/toolbarButtons';
import { SHORT_LABELS, SHORTCUTS } from '../toolbar/labels';
import { EDITS, isNonImageViewport, toolApplies } from '../nonImage/active';
import { openSettings } from '../settings/SettingsMenu';

/**
 * Command palette (Darkroom): Ctrl K (⌘K on a Mac) opens a search over every
 * tool, view, layout and setting, so nothing is more than a few keystrokes
 * away. Arrow keys move, Enter runs, Esc closes.
 */

type Action = { id: string; group: string; label: string; icon?: string; hint?: string; keywords?: string; run: () => void; off?: () => string | undefined };

const GROUP_NAMES: Record<string, string> = {
  'leniewer.navigate': 'Navigate',
  'leniewer.image': 'Image',
  'leniewer.measure': 'Measure',
  'leniewer.annotate': 'Annotate',
  'leniewer.views': 'Views',
  'leniewer.compare': 'Compare',
};

const LAYOUTS = [
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 2],
  [1, 3],
  [2, 3],
  [3, 3],
];

function useActions({ servicesManager, commandsManager, extras }): Action[] {
  const { toolbarService, viewportGridService } = servicesManager.services;
  return useMemo(() => {
    const list: Action[] = [];
    for (const [section, ids] of Object.entries(leniewerToolbarSections as Record<string, string[]>)) {
      const group = GROUP_NAMES[section];
      if (!group) continue;
      for (const id of ids) {
        if (id === 'Layout') continue;
        const props: any = toolbarService.getButtonProps(id);
        if (!props?.commands) continue;
        list.push({
          id: `tool:${id}`,
          group,
          label: SHORT_LABELS[id] ?? props.label ?? id,
          icon: props.icon,
          hint: SHORTCUTS[id],
          keywords: [props.label, props.tooltip, id].filter(Boolean).join(' '),
          off: () => {
            const now: any = toolbarService.getButtonProps(id);
            return now?.disabled ? now.disabledText || 'Not available here' : undefined;
          },
          run: () => {
            const viewportId = viewportGridService.getActiveViewportId();
            // The same commands the ribbon button runs (see useToolbar's onInteraction).
            const commands = [props.commands]
              .flat()
              .filter(Boolean)
              .map(command => () => commandsManager.run(command, { itemId: id, viewportId }));
            toolbarService.recordInteraction({ itemId: id, viewportId, ...props, commands }, { refreshProps: { viewportId } });
          },
        });
      }
    }
    for (const [r, c] of LAYOUTS) {
      list.push({
        id: `layout:${r}x${c}`,
        group: 'Layout',
        label: `Layout ${r} × ${c}`,
        icon: 'layout',
        keywords: 'grid viewports',
        run: () => commandsManager.run('setViewportGridLayout', { numRows: r, numCols: c }),
      });
    }
    for (const name of THEME_NAMES) {
      list.push({
        id: `theme:${name}`,
        group: 'Room light',
        label: THEME_LABELS[name].label,
        icon: name === 'daylight' ? 'sun' : name === 'clinic' ? 'lamp' : 'moon',
        keywords: 'theme room light brightness dark',
        run: () => setLeniewerTheme(name),
      });
    }
    list.push(
      { id: 'undo', group: 'Edit', label: 'Undo', icon: 'undo', hint: 'Ctrl Z', run: () => commandsManager.run('undo') },
      { id: 'redo', group: 'Edit', label: 'Redo', icon: 'redo', hint: 'Ctrl Y', run: () => commandsManager.run('redo') },
      { id: 'settings', group: 'Workstation', label: 'Settings', icon: 'settings', keywords: 'preferences options', run: () => openSettings('general') },
      { id: 'shortcuts', group: 'Workstation', label: 'Keyboard shortcuts', icon: 'keyboard', keywords: 'hotkeys keys', run: () => openSettings('shortcuts') },
      { id: 'about', group: 'Workstation', label: 'About Leniewer', icon: 'info', keywords: 'version regulatory', run: () => openSettings('about') },
      ...extras
    );
    // Report actions, when the report extension has registered them.
    const has = (name: string) => {
      try {
        return !!commandsManager.getCommand?.(name);
      } catch {
        return false;
      }
    };
    if (has('leniewerSaveReport')) {
      list.push(
        { id: 'report-save', group: 'Report', label: 'Save report draft', icon: 'check', keywords: 'report save draft', run: () => commandsManager.run('leniewerSaveReport') },
        { id: 'report-final', group: 'Report', label: 'Mark report final', icon: 'check', keywords: 'report sign final', run: () => commandsManager.run('leniewerSaveReport', { final: true }) }
      );
    }
    if (has('leniewerPrintReport')) {
      list.push({ id: 'report-print', group: 'Report', label: 'Print report', icon: 'capture', keywords: 'report print pdf export', run: () => commandsManager.run('leniewerPrintReport') });
    }
    return list;
  }, [toolbarService, viewportGridService, commandsManager, servicesManager, extras]);
}

function matches(a: Action, q: string) {
  if (!q) return true;
  const hay = `${a.label} ${a.group} ${a.keywords ?? ''}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every(w => hay.includes(w));
}

export function CommandPalette({ servicesManager, commandsManager, extras = [] }: { servicesManager: any; commandsManager: any; extras?: Action[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const actions = useActions({ servicesManager, commandsManager, extras });
  // Tools that do nothing on an ECG, PDF, video or message are left out.
  const shown = useMemo(() => {
    const nonImage = open && isNonImageViewport(servicesManager);
    return actions.filter(
      a =>
        matches(a, q) &&
        !(nonImage && EDITS.has(a.id)) &&
        (!a.id.startsWith('tool:') || toolApplies(a.id.slice(5), nonImage))
    );
  }, [actions, q, open, servicesManager]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(o => !o);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  useEffect(() => {
    if (open) {
      setQ('');
      setSel(0);
    }
  }, [open]);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${sel}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  const run = (a?: Action) => {
    if (!a || a.off?.()) return;
    setOpen(false);
    // Let the dialog close and focus return before the action runs.
    window.setTimeout(a.run, 0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Keep the viewer's own shortcuts from firing while typing here.
    e.stopPropagation();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel(s => Math.min(s + 1, shown.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel(s => Math.max(s - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(shown[sel]);
    }
  };

  let lastGroup = '';
  return (
    <Dialog open={open} onOpenChange={setOpen} title="Command palette" width={560} className="lw-cmdk" data-cy="lw-command-palette">
      <div className="lw-cmdk-input">
        <Icon name="search" size={18} />
        <input
          autoFocus
          value={q}
          onChange={e => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search tools, views, layouts and settings"
          aria-label="Search commands"
          data-cy="lw-command-input"
          role="combobox"
          aria-expanded
          aria-controls="lw-cmdk-list"
          aria-activedescendant={shown[sel] ? `lw-cmdk-${shown[sel].id}` : undefined}
        />
      </div>
      <div className="lw-cmdk-list" id="lw-cmdk-list" role="listbox" ref={listRef}>
        {!shown.length && <div className="lw-cmdk-empty">Nothing matches “{q}”.</div>}
        {shown.map((a, i) => {
          const head = a.group !== lastGroup ? <div className="lw-cmdk-group">{a.group}</div> : null;
          lastGroup = a.group;
          const off = a.off?.();
          return (
            <React.Fragment key={a.id}>
              {head}
              <button
                type="button"
                id={`lw-cmdk-${a.id}`}
                role="option"
                aria-selected={i === sel}
                aria-disabled={!!off}
                data-selected={i === sel}
                data-index={i}
                data-cy="lw-command"
                title={off}
                className="lw-cmdk-item"
                onMouseMove={() => setSel(i)}
                onClick={() => run(a)}
                tabIndex={-1}
              >
                {a.icon && <Icon name={a.icon} size={16} />}
                <span>{a.label}</span>
                {(off || a.hint) && <span className="lw-menu-hint">{off ?? a.hint}</span>}
              </button>
            </React.Fragment>
          );
        })}
      </div>
      <div className="lw-cmdk-foot">
        <span>↑↓ move</span>
        <span>Enter run</span>
        <span>Esc close</span>
      </div>
    </Dialog>
  );
}
