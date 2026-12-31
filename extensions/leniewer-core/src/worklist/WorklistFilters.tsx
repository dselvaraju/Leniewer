import React, { useRef, useState } from 'react';
import { Button, Dialog, Icon, Menu, MenuCheckItem, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../ui';
import type { DateRange } from './useStudySearch';
import type { SavedList } from './worklistStores';
import { SortBy, SORTS } from './headline';
import { RANGES, rangeText } from './words';

const COMMON = ['CT', 'MR', 'CR', 'DX', 'US', 'MG', 'PT', 'NM', 'XA'];
const REST = ['RF', 'ES', 'ECG', 'DOC', 'OT'];

/** One group of buttons is one stop for the Tab key; left and right move inside it. */
export function Group({ children, className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const buttons = () => [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
  React.useLayoutEffect(() => {
    const all = buttons();
    if (all.includes(document.activeElement as HTMLButtonElement)) return;
    const stop = all.find(b => b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-pressed') === 'true') ?? all[0];
    all.forEach(b => (b.tabIndex = b === stop ? 0 : -1));
  });
  return (
    <div
      ref={ref}
      className={className}
      onFocus={e => buttons().forEach(b => (b.tabIndex = b === e.target ? 0 : -1))}
      onKeyDown={e => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        const all = buttons();
        e.preventDefault();
        all[(all.indexOf(document.activeElement as HTMLButtonElement) + step + all.length) % all.length]?.focus();
      }}
      {...rest}
    >
      {children}
    </div>
  );
}

/** `width` is what the list has; less than 720 folds everything into menus. */
type Props = {
  width: number;
  lists: SavedList[];
  active: string | null;
  unopenedOnly: boolean;
  unopened: number;
  /** Nothing is filtered: all studies are listed. */
  plain: boolean;
  /** The list just deleted; for a few seconds it can be had back. */
  deleted: { name: string; undo: () => void } | null;
  onAll: () => void;
  onUnopened: () => void;
  onList: (l: SavedList) => void;
  onSave: () => void;
  onRename: (l: SavedList) => void;
  onDelete: (l: SavedList) => void;
  range: DateRange;
  onRange: (r: DateRange) => void;
  modalities: string[];
  onModalities: (m: string[]) => void;
};

function ListMenu({ list, onRename, onDelete, children, open, onOpenChange }: { list: SavedList; children: React.ReactElement; open?: boolean; onOpenChange?: (o: boolean) => void } & Pick<Props, 'onRename' | 'onDelete'>) {
  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <MenuTrigger asChild>{children}</MenuTrigger>
      <MenuContent>
        <MenuItem icon="text" onSelect={() => onRename(list)}>Rename</MenuItem>
        <MenuItem icon="trash" onSelect={() => onDelete(list)} data-cy="lw-list-delete">Delete</MenuItem>
      </MenuContent>
    </Menu>
  );
}

function DatesDialog({ open, range, onClose, onRange }: { open: boolean; range: DateRange; onClose: () => void; onRange: Props['onRange'] }) {
  const dashed = (d: string) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
  const [from, setFrom] = useState(typeof range === 'object' ? dashed(range.from) : '');
  const [to, setTo] = useState(typeof range === 'object' ? dashed(range.to) : '');
  const wrong = !!from && !!to && from > to;
  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()} title="Study dates" width={420} data-cy="lw-dates-dialog">
      <form
        onSubmit={e => {
          e.preventDefault();
          if (wrong || !(from || to)) return;
          const plain = (d: string) => d.replace(/-/g, '');
          onRange({ from: plain(from || '1900-01-01'), to: plain(to || [from, new Date().toLocaleDateString('sv')].sort()[1]) });
          onClose();
        }}
      >
        <div className="lw-wl-dates">
          <label>From <input className="lw-input" type="date" value={from} onChange={e => setFrom(e.target.value)} data-cy="lw-date-from" /></label>
          <label>To <input className="lw-input" type="date" value={to} onChange={e => setTo(e.target.value)} data-cy="lw-date-to" /></label>
        </div>
        <div className="lw-dialog-foot">
          <span className="lw-set-hint" role="status">{wrong ? 'The first day is after the last.' : ''}</span>
          <Button variant="primary" type="submit" disabled={wrong || !(from || to)} data-cy="lw-dates-set">Show these days</Button>
        </div>
      </form>
    </Dialog>
  );
}

export function WorklistFilters(p: Props) {
  const [dates, setDates] = useState(false);
  const [listMenu, setListMenu] = useState<string | null>(null);
  const toggle = (m: string) => p.onModalities(p.modalities.includes(m) ? p.modalities.filter(x => x !== m) : [...p.modalities, m]);
  const custom = typeof p.range === 'object';
  const allOn = p.active === null && !p.unopenedOnly && p.plain;
  const active = p.lists.find(l => l.id === p.active);
  const dialog = dates && <DatesDialog open range={p.range} onClose={() => setDates(false)} onRange={p.onRange} />;
  const undo = p.deleted && (
    <span className="lw-wl-undo" role="status">
      <span>“{p.deleted.name}” deleted</span>
      <button type="button" className="lw-link" onClick={p.deleted.undo} data-cy="lw-list-undo">Undo</button>
    </span>
  );
  const unopenedOn = p.active === null && p.unopenedOnly;

  if (p.width < 720) {
    const listName = active?.name ?? (unopenedOn ? 'Not yet opened' : 'All studies');
    return (
      <div className="lw-wl-menus">
        <Menu>
          <MenuTrigger asChild><button type="button" className="lw-wpill" data-cy="lw-menu-lists"><span>{listName}</span><Icon name="chevron-down" size={14} /></button></MenuTrigger>
          <MenuContent>
            <MenuCheckItem checked={allOn} onSelect={p.onAll}>All studies</MenuCheckItem>
            <MenuCheckItem checked={unopenedOn} onSelect={p.onUnopened} hint={p.unopened}>Not yet opened</MenuCheckItem>
            {p.lists.length > 0 && <MenuSeparator />}
            {p.lists.map(l => <MenuCheckItem key={l.id} checked={l.id === p.active} onSelect={() => p.onList(l)}>{l.name}</MenuCheckItem>)}
            {active && (
              <>
                <MenuSeparator />
                <MenuItem icon="text" onSelect={() => p.onRename(active)}>Rename this list</MenuItem>
                <MenuItem icon="trash" onSelect={() => p.onDelete(active)}>Delete this list</MenuItem>
              </>
            )}
            <MenuSeparator />
            <MenuItem icon="plus" disabled={p.plain && !p.unopenedOnly} onSelect={p.onSave}>Save list</MenuItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger asChild><button type="button" className="lw-wpill" data-cy="lw-menu-dates"><span>{rangeText(p.range)}</span><Icon name="chevron-down" size={14} /></button></MenuTrigger>
          <MenuContent>
            {RANGES.map(r => <MenuCheckItem key={r.id} checked={p.range === r.id} onSelect={() => p.onRange(r.id)}>{r.label}</MenuCheckItem>)}
            <MenuCheckItem checked={custom} onSelect={() => setDates(true)}>{custom ? rangeText(p.range) : 'Dates'}</MenuCheckItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger asChild><button type="button" className="lw-wpill" data-cy="lw-menu-modality"><span>{p.modalities.join(', ') || 'Any modality'}</span><Icon name="chevron-down" size={14} /></button></MenuTrigger>
          <MenuContent className="lw-menu lw-wl-long-menu">
            <MenuCheckItem checked={!p.modalities.length} onSelect={() => p.onModalities([])}>Any modality</MenuCheckItem>
            {[...COMMON, ...REST].map(m => <MenuCheckItem key={m} checked={p.modalities.includes(m)} onSelect={e => { e.preventDefault(); toggle(m); }}>{m}</MenuCheckItem>)}
          </MenuContent>
        </Menu>
        {undo}
        {dialog}
      </div>
    );
  }

  // As many lists as fit; the active one always.
  let room = p.width - 118 - 160 - 116 - 130;
  const fitting = p.lists.filter(l => (room -= 40 + 8 * Math.min(24, l.name.length)) >= 0);
  if (active && !fitting.includes(active)) fitting.splice(-1, 1, active);
  const more = p.lists.filter(l => !fitting.includes(l));
  // As many modalities as fit beside the dates; a chosen one is never left in the menu.
  const fit = Math.max(2, Math.min(COMMON.length, Math.floor((p.width - (custom ? 510 : 375) - 180) / 42)));
  const visible = [...COMMON, ...REST].filter((m, i) => i < fit || p.modalities.includes(m));
  const hidden = [...COMMON, ...REST].filter(m => !visible.includes(m));

  return (
    <>
      <Group className="lw-wl-lists" role="group" aria-label="Lists" data-cy="lw-worklists">
        <button type="button" className="lw-wpill" aria-pressed={allOn} onClick={p.onAll} data-cy="lw-list-all">All studies</button>
        <button type="button" className="lw-wpill" aria-pressed={unopenedOn} onClick={p.onUnopened} data-cy="lw-list-unread">
          Not yet opened <span className="lw-wl-id">{p.unopened}</span>
        </button>
        {fitting.map(l => (
          <span key={l.id} className="lw-wpill-pair">
            <button
              type="button"
              className="lw-wpill"
              aria-pressed={l.id === p.active}
              onClick={() => p.onList(l)}
              onContextMenu={e => {
                e.preventDefault();
                setListMenu(l.id);
              }}
              data-cy="lw-saved-list"
            >
              <span className="lw-wpill-name" title={l.name}>{l.name}</span>
            </button>
            {(l.id === p.active || l.id === listMenu) && (
              <ListMenu list={l} onRename={p.onRename} onDelete={p.onDelete} open={listMenu === l.id} onOpenChange={o => setListMenu(o ? l.id : null)}>
                <Button size="icon" icon="more" aria-label={`Rename or delete ${l.name}`} data-cy="lw-list-menu" />
              </ListMenu>
            )}
          </span>
        ))}
        {more.length > 0 && (
          <Menu>
            <MenuTrigger asChild><button type="button" className="lw-wpill">More lists<Icon name="chevron-down" size={14} /></button></MenuTrigger>
            <MenuContent>{more.map(l => <MenuItem key={l.id} onSelect={() => p.onList(l)}>{l.name}</MenuItem>)}</MenuContent>
          </Menu>
        )}
        <button type="button" className="lw-wpill" disabled={p.plain && !p.unopenedOnly} onClick={p.onSave} data-cy="lw-save-list"><Icon name="plus" size={16} />Save list</button>
        {undo}
      </Group>
      <div className="lw-wl-filters">
        <Group role="group" aria-label="Study date">
          {RANGES.map(r => (
            <button key={r.id} type="button" className="lw-filter" aria-pressed={p.range === r.id} onClick={() => p.onRange(r.id)}>{r.label}</button>
          ))}
          <button type="button" className="lw-filter" aria-pressed={custom} onClick={() => setDates(true)} data-cy="lw-dates">{custom ? rangeText(p.range) : 'Dates'}</button>
        </Group>
        <Group role="group" aria-label="Modality">
          <button type="button" className="lw-filter" aria-pressed={!p.modalities.length} onClick={() => p.onModalities([])}>Any modality</button>
          {visible.map(m => (
            <button key={m} type="button" className="lw-filter" aria-pressed={p.modalities.includes(m)} onClick={() => toggle(m)}>{m}</button>
          ))}
          {hidden.length > 0 && (
            <Menu>
              <MenuTrigger asChild><button type="button" className="lw-filter" data-cy="lw-more-modalities">More<Icon name="chevron-down" size={12} /></button></MenuTrigger>
              <MenuContent align="end">{hidden.map(m => <MenuItem key={m} onSelect={() => toggle(m)}>{m}</MenuItem>)}</MenuContent>
            </Menu>
          )}
        </Group>
      </div>
      {dialog}
    </>
  );
}

export function SortMenu({ sort, onSort }: { sort: SortBy; onSort: (s: SortBy) => void }) {
  const label = SORTS.find(s => s.id === sort)?.label ?? 'Modality, last first';
  return (
    <Menu>
      <MenuTrigger asChild>
        <button type="button" className="lw-wpill" aria-label={`Sorted: ${label}`} data-cy="lw-sort"><Icon name="sort" size={16} /><span className="lw-wl-wide">{label}</span></button>
      </MenuTrigger>
      <MenuContent align="end">
        {SORTS.map(s => <MenuCheckItem key={s.id} checked={s.id === sort} onSelect={() => onSort(s.id)}>{s.label}</MenuCheckItem>)}
      </MenuContent>
    </Menu>
  );
}
