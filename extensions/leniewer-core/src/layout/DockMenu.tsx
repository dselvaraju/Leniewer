import React, { useLayoutEffect, useRef, useState } from 'react';
import { Area, boxAround } from '../contextMenu/ringMath';
import { Icon } from '../ui';
import { lineHeight } from './screen';

export type DockEntry = {
  id: string;
  label: string;
  icon?: string;
  hint?: string;
  /** Tool in use, or a switch that is on. */
  on?: boolean;
  /** Why it cannot be used now. */
  off?: string;
  /** Has a tick, not a one-time action. */
  isSwitch?: boolean;
  run: () => void;
  /** Leaves the menu open: it opens another. */
  stays?: boolean;
};
export type DockSectionOfMenu = { title?: string; entries: DockEntry[]; before?: React.ReactNode; columns?: number };

/** Moves through the items of a menu with the arrow keys; a grid of sizes has rows as well. */
function moveInMenu(root: HTMLElement, key: string): boolean {
  const items = [...root.querySelectorAll<HTMLElement>('[data-menu-item]')];
  const now = items.indexOf(document.activeElement as HTMLElement);
  const cell = now >= 0 && items[now].dataset.cell;
  const columns = cell ? 4 : Number(items[now]?.dataset.columns ?? 1);
  const step = { ArrowDown: columns, ArrowUp: -columns, ArrowRight: columns > 1 ? 1 : 0, ArrowLeft: columns > 1 ? -1 : 0 }[key];
  let next: number;
  if (key === 'Home') next = 0;
  else if (key === 'End') next = items.length - 1;
  else if (step === undefined) return false;
  else next = now < 0 ? (step < 0 ? items.length - 1 : 0) : Math.max(0, Math.min(items.length - 1, now + step));
  items[next]?.focus();
  return true;
}

/**
 * The menu of a dock button, above it and always inside the window, or, given
 * `around`, centred on a point of the images and kept inside them. A dock menu never
 * takes the keyboard from the image unless it was opened with a key.
 */
export function DockMenu({
  id,
  label,
  anchor,
  around,
  sections,
  byKey,
  onClose,
}: {
  id: string;
  label: string;
  anchor?: HTMLElement | null;
  around?: { area: Area; x: number; y: number };
  sections: DockSectionOfMenu[];
  byKey: boolean;
  /** `toPane`: the keyboard goes back to the image. */
  onClose: (toPane: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<React.CSSProperties>({ visibility: 'hidden', left: 0, bottom: 0 });

  useLayoutEffect(() => {
    const put = () => {
      if (!ref.current) return;
      if (around) setPlace({ ...boxAround(around.area, around.x, around.y, ref.current.offsetWidth, ref.current.offsetHeight), maxHeight: around.area.height - 16 });
      if (!anchor) return;
      const a = anchor.getBoundingClientRect();
      const width = ref.current.offsetWidth;
      const left = Math.max(8, Math.min(a.left + a.width / 2 - width / 2, window.innerWidth - width - 8));
      const bottom = window.innerHeight - a.top + 12;
      setPlace({ left, bottom, maxHeight: window.innerHeight - bottom - lineHeight() - 8 });
    };
    put();
    window.addEventListener('resize', put);
    return () => window.removeEventListener('resize', put);
  }, [anchor, id, sections.length]);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!byKey) return around && root?.focus({ preventScroll: true });
    (root?.querySelector<HTMLElement>('[data-menu-item][data-active=true]') ?? root?.querySelector<HTMLElement>('[data-menu-item]'))?.focus();
  }, [byKey, id, place.visibility]); // once it can be seen

  return (
    <div
      ref={ref}
      className="lw-menu lw-dock-menu"
      role="menu"
      tabIndex={-1}
      aria-label={label}
      data-cy={`lw-dock-menu-${id}`}
      style={place}
      onMouseDown={e => e.preventDefault()}
      onKeyDown={e => {
        if (moveInMenu(e.currentTarget, e.key)) {
          e.preventDefault();
          e.stopPropagation();
        } else if (e.key !== 'Escape' && !e.ctrlKey && !e.metaKey) {
          e.stopPropagation();
        }
      }}
    >
      {sections.map((s, i) => (
        <div key={i} role="group" aria-label={s.title} className="lw-dock-menu-part">
          {s.title && <div className="lw-menu-label">{s.title}</div>}
          {s.before}
          <div style={s.columns ? { display: 'grid', gridTemplateColumns: `repeat(${s.columns}, 1fr)` } : undefined}>
            {s.entries.map(e => (
              <button
                key={e.id}
                type="button"
                tabIndex={-1}
                role={e.isSwitch ? 'menuitemcheckbox' : 'menuitem'}
                aria-checked={e.isSwitch ? !!e.on : undefined}
                aria-disabled={!!e.off}
                title={e.off}
                className="lw-menu-item"
                data-menu-item
                data-columns={s.columns}
                data-cy={e.id}
                data-active={!!e.on}
                onClick={ev => {
                  if (e.off) return;
                  e.run();
                  // A press with Enter or Space has no pointer position.
                  if (!e.stays) onClose(ev.detail === 0);
                }}
              >
                {e.icon && <Icon name={e.icon} size={18} />}
                <span>{e.label}</span>
                {e.isSwitch && e.on && <Icon name="check" size={16} className="lw-menu-tick" />}
                {e.hint && <span className="lw-menu-hint">{e.hint}</span>}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
