import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, Icon, THEME_LABELS, THEME_NAMES, setLeniewerTheme } from '../ui';
import { DOCK_GROUPS } from '../toolbar/toolbarButtons';
import { keyOf, SHORT_LABELS } from '../toolbar/labels';
import { windowPresets } from '../toolbar/presets';
import { isNonImageViewport, NOT_FOR_THIS_ITEM, toolApplies } from '../nonImage/active';
import type { Press } from '../report/reviewNotes';
import { openSettings } from '../settings/SettingsMenu';

/**
 * Find a tool: Ctrl K (⌘K on a Mac) searches every tool, preset, layout and
 * setting. What cannot be used now is listed with the reason. Arrow keys move,
 * Enter runs, Esc closes.
 */

export type Action = { id: string; group: string; label: string; icon?: string; hint?: string; keywords?: string; run: () => void; off?: () => string | undefined };

const LAYOUTS = Array.from({ length: 16 }, (_, i) => [Math.floor(i / 4) + 1, (i % 4) + 1]);

function buildActions({ servicesManager, commandsManager, hotkeysManager, extras }: any): Action[] {
  const { toolbarService, viewportGridService } = servicesManager.services;
  const imagesOnly = () => (isNonImageViewport(servicesManager) ? NOT_FOR_THIS_ITEM : undefined);
  const list: Action[] = [];
  const tools = (ids: string[], group: string) => {
    for (const id of ids) {
      const props: any = toolbarService.getButtonProps(id);
      if (!props?.commands) continue;
      list.push({
        id: `tool:${id}`,
        group,
        label: SHORT_LABELS[id] ?? props.label ?? id,
        icon: props.icon,
        hint: keyOf(hotkeysManager, id),
        keywords: [props.label, props.tooltip, id].filter(Boolean).join(' '),
        off: () => {
          if (!toolApplies(id, isNonImageViewport(servicesManager))) return NOT_FOR_THIS_ITEM;
          const now: any = toolbarService.getButtonProps(id);
          return now?.disabled ? now.disabledText || 'Not available here' : undefined;
        },
        run: () => {
          const viewportId = viewportGridService.getActiveViewportId();
          // The same commands the dock runs (see useToolbar's onInteraction).
          const commands = [props.commands]
            .flat()
            .filter(Boolean)
            .map(command => () => commandsManager.run(command, { itemId: id, viewportId }));
          toolbarService.recordInteraction({ itemId: id, viewportId, ...props, commands }, { refreshProps: { viewportId } });
        },
      });
    }
  };
  for (const g of DOCK_GROUPS) {
    tools(g.tools, g.label);
    if (g.id !== 'window') continue;
    const { modality, list: presets } = windowPresets({ servicesManager, commandsManager, hotkeysManager });
    for (const p of presets) {
      list.push({ id: p.id, group: g.label, label: p.detail ? `${p.name} (${p.detail})` : p.name, icon: 'presets', hint: p.key, keywords: `${modality} preset window level`, off: imagesOnly, run: p.apply });
    }
  }
  for (const [r, c] of LAYOUTS) {
    list.push({
      id: `layout:${r}x${c}`,
      group: 'Compare',
      label: `Layout ${r} × ${c}`,
      icon: 'layout',
      keywords: `grid viewports panes ${r}x${c}`,
      run: () => commandsManager.run('setViewportGridLayout', { numRows: r, numCols: c }),
    });
  }
  list.push(
    { id: 'stage-next', group: 'Compare', label: 'Next arrangement', icon: 'chevron-right', hint: keyOf(hotkeysManager, 'nextStage'), keywords: 'protocol stage', run: () => commandsManager.run('nextStage') },
    { id: 'stage-previous', group: 'Compare', label: 'Previous arrangement', icon: 'chevron-left', hint: keyOf(hotkeysManager, 'previousStage'), keywords: 'protocol stage', run: () => commandsManager.run('previousStage') }
  );
  for (const name of THEME_NAMES) {
    list.push({
      id: `theme:${name}`,
      group: 'Look',
      label: THEME_LABELS[name].label,
      icon: 'look',
      keywords: 'theme look room light brightness dark reading daylight',
      run: () => setLeniewerTheme(name),
    });
  }
  list.push(
    { id: 'settings', group: 'Workstation', label: 'Settings', icon: 'settings', keywords: 'preferences options', run: () => openSettings('general') },
    { id: 'shortcuts', group: 'Workstation', label: 'Keyboard shortcuts', icon: 'keyboard', keywords: 'hotkeys keys', run: () => openSettings('shortcuts') },
    { id: 'about', group: 'Workstation', label: 'About Leniewer', icon: 'info', keywords: 'version regulatory archive', run: () => openSettings('about') },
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
  if (has('leniewerReviewReport')) {
    const review = (id: string, label: string, icon: string, keywords: string, focus?: Press) =>
      list.push({ id, group: 'Report', label, icon, hint: focus ? undefined : keyOf(hotkeysManager, 'leniewer.review'), keywords, run: () => commandsManager.run('leniewerReviewReport', { focus }) });
    review('report-review', 'Review and finish report', 'check', 'report finish check');
    review('report-save', 'Save report draft', 'check', 'report save draft', 'save');
    review('report-final', 'Mark report final', 'check', 'report sign final', 'final');
    review('report-print', 'Print report', 'capture', 'report print pdf export', 'print');
  }
  // Tools of one group stand together, whatever added them.
  const order = [...new Set(list.map(a => a.group))];
  return order.flatMap(group => list.filter(a => a.group === group));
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

export function CommandPalette({ servicesManager, commandsManager, hotkeysManager, extras = [] }: { servicesManager: any; commandsManager: any; hotkeysManager?: any; extras?: Action[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  // As things are when it opens: the presets are those of the active pane.
  const actions = useMemo(
    () => (open ? buildActions({ servicesManager, commandsManager, hotkeysManager, extras }) : []),
    [open] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const shown = useMemo(() => actions.filter(a => matches(a, q)), [actions, q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopPropagation();
        // Emptied here and not once it is drawn: on a slow computer that took the first letters typed, and Enter ran another tool.
        setQ('');
        setSel(0);
        setOpen(o => !o);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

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
    <Dialog open={open} onOpenChange={setOpen} title="Find a tool" width={560} className="lw-cmdk" data-cy="lw-command-palette">
      <div className="lw-cmdk-input">
        <Icon name="search" size={18} />
        <input
          autoFocus
          value={q}
          onChange={e => (setQ(e.target.value), setSel(0))}
          onKeyDown={onKeyDown}
          placeholder="Find a tool, preset, layout or setting"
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
