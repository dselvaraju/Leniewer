import React from 'react';
import { useSystem } from '@ohif/core';
import { isNonImageViewport } from '../nonImage/active';
import { showsPlane } from '../keyImages/commands';
import { compareSections } from '../layout/compareMenu';
import { DockMenu } from '../layout/DockMenu';
import { focusPanes } from '../layout/focus';
import { canRedo, canUndo } from '../rendering/firstTouch';
import { prefs } from '../settings/prefs';
import { scrollTogether } from '../scroll/follower';
import { useTools } from '../toolbar/useTools';
import { Icon } from '../ui';
import { imageArea } from './openGestures';
import { COMPARE, ringChoices, whyDimmed } from './ringChoices';
import { boxAround, CENTRE, placeAt, placeForKey, placeOffset, RING } from './ringMath';
import { useMenuKeys } from './useMenuKeys';
import { ViewportMenu, viewportMenuStore } from './viewportMenuStore';

/** Further than this from where the ring was asked for, the pointer has moved. */
const STILL = { mouse: 4, touch: 10, key: 0 };
/** Room for the reason of a dimmed place, three lines at most. */
const REASON = { width: 280, height: 72 };

/** Six tools around the pointer, each always the same way and 80 px off; the middle opens the list of all. */
export function ToolRing({ menu }: { menu: ViewportMenu }) {
  const { servicesManager } = useSystem() as any;
  const tools = useTools();
  const ref = React.useRef<HTMLDivElement>(null);
  const [at, setAt] = React.useState<number | null>(menu.by === 'key' ? 0 : null);
  /** Moved to with a key: only then the place is outlined. */
  const [byKey, setByKey] = React.useState(menu.by === 'key');
  const moved = React.useRef(false);
  const [area] = React.useState(imageArea);
  const { left, top } = boxAround(area, menu.x, menu.y, RING.size, RING.size);
  const mid = { x: left + RING.size / 2, y: top + RING.size / 2 };

  const [pane] = React.useState(() => {
    const { viewportGridService, displaySetService, cornerstoneViewportService } = servicesManager.services;
    const [uid] = viewportGridService.getState().viewports.get(menu.viewportId)?.displaySetInstanceUIDs ?? [];
    return {
      empty: !uid,
      nonImage: isNonImageViewport(servicesManager, menu.viewportId),
      plane: showsPlane(cornerstoneViewportService.getCornerstoneViewport(menu.viewportId), uid && displaySetService.getDisplaySetByUID(uid)),
      canUndo: canUndo(),
      canRedo: canRedo(),
    };
  });
  const show = (what: 'list' | 'compare') => viewportMenuStore.change({ show: what, by: byKey ? 'key' : menu.by });
  const places = ringChoices(prefs.get().ring).map(id => {
    const tool = tools.get(id);
    return {
      id,
      label: id === COMPARE ? 'Compare' : (tool?.label ?? id),
      icon: id === COMPARE ? 'g-compare' : (tool?.icon ?? id),
      on: !!tool?.on,
      off: whyDimmed(id, pane, tool ? tool.off : 'Not available here'),
      run: id === COMPARE ? () => show('compare') : () => (viewportMenuStore.close(), focusPanes(), tool!.press()),
    };
  });

  React.useLayoutEffect(() => {
    (at === null ? ref.current : ref.current?.querySelector<HTMLElement>(`[data-place="${at}"]`))?.focus({ preventScroll: true });
  }, [at]);
  useMenuKeys(key => {
    const next = placeForKey(key, at);
    if (next === undefined) return;
    setAt(next);
    setByKey(true);
  });

  const point = (i: number | null) => {
    setAt(i);
    setByKey(false);
  };
  const press = (i: number | null) => {
    if (i === null) return viewportMenuStore.close();
    if (i === CENTRE) return show('list');
    setAt(i);
    if (!places[i].off) places[i].run();
  };
  const under = (e: { clientX: number; clientY: number }) => placeAt(e.clientX - mid.x, e.clientY - mid.y);
  const hasMoved = (e: { clientX: number; clientY: number }) => (moved.current ||= Math.hypot(e.clientX - menu.x, e.clientY - menu.y) > STILL[menu.by]);

  // The finger of a long press belongs to the image it began on, so it is followed from the window.
  const follow = React.useRef<(e: PointerEvent) => void>(() => {});
  follow.current = e => {
    if (!viewportMenuStore.get()?.held) return;
    const i = hasMoved(e) ? under(e) : null;
    if (e.type === 'pointermove') return point(i);
    viewportMenuStore.change({ held: false });
    if (e.type === 'pointerup' && moved.current && i !== CENTRE) press(i);
  };
  React.useEffect(() => {
    const on = (e: PointerEvent) => follow.current(e);
    const types = ['pointermove', 'pointerup', 'pointercancel'] as const;
    types.forEach(t => window.addEventListener(t, on, true));
    return () => types.forEach(t => window.removeEventListener(t, on, true));
  }, []);

  const second = React.useRef<{ x: number; y: number } | null>(null);
  const reason = at === null ? undefined : places[at]?.off;
  const half = REASON.width / 2 + RING.clear;
  const below = top + RING.size + REASON.height <= area.top + area.height;
  return (
    <div
      className="lw-ring-ground"
      onPointerDown={e => {
        if (!e.isPrimary) viewportMenuStore.close();
        else if (e.button === 2) second.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={e => !menu.held && e.pointerType !== 'touch' && hasMoved(e) && point(under(e))}
      onPointerUp={e => {
        const from = second.current;
        second.current = null;
        if (e.button !== 2 || !from) return;
        if (Math.hypot(e.clientX - from.x, e.clientY - from.y) <= STILL.mouse) show('list');
        else viewportMenuStore.close();
      }}
      onClick={e => {
        // A press with the keyboard, or by a screen reader, has no position.
        if (e.detail === 0) return press(Number((e.target as Element).closest<HTMLElement>('[data-place]')?.dataset.place ?? CENTRE));
        if (menu.by === 'mouse' && !hasMoved(e)) return show('list');
        press(under(e));
      }}
    >
      <div ref={ref} className="lw-ring" role="menu" aria-label="Tool ring" tabIndex={-1} data-cy="lw-tool-ring" data-keys={byKey} style={{ left, top }}>
        {places.map((p, i) => {
          const { x, y } = placeOffset(i);
          return (
            <button
              key={p.id}
              type="button"
              tabIndex={-1}
              role={p.on ? 'menuitemcheckbox' : 'menuitem'}
              aria-checked={p.on || undefined}
              aria-disabled={!!p.off}
              aria-description={p.off}
              aria-haspopup={p.id === COMPARE ? 'menu' : undefined}
              className="lw-ring-place"
              data-cy={`ring-${p.id}`}
              data-place={i}
              data-at={i === at}
              data-active={p.on}
              style={{ transform: `translate(${x}px, ${y}px)` }}
            >
              <Icon name={p.icon} size={20} />
              <span>{p.label}</span>
            </button>
          );
        })}
        <button type="button" tabIndex={-1} role="menuitem" aria-haspopup="menu" className="lw-ring-place lw-ring-core" data-cy="ring-all" data-place={CENTRE} data-at={at === CENTRE}>
          <span>All tools</span>
        </button>
      </div>
      {reason && (
        <div
          className="lw-ring-reason"
          data-cy="lw-ring-reason"
          aria-hidden="true"
          style={{
            left: Math.max(area.left + half, Math.min(mid.x, area.left + area.width - half)),
            maxWidth: REASON.width,
            ...(below ? { top: top + RING.size + RING.clear } : { bottom: window.innerHeight - top + RING.clear }),
          }}
        >
          {reason}
        </div>
      )}
    </div>
  );
}

/** The dock's Compare menu, where the ring was. */
export function RingCompare({ menu }: { menu: ViewportMenu }) {
  const system = useSystem() as any;
  React.useSyncExternalStore(scrollTogether.subscribe, scrollTogether.getVersion);
  const [area] = React.useState(imageArea);
  const close = () => {
    viewportMenuStore.close();
    focusPanes();
  };
  return (
    <DockMenu
      id="compare"
      label="Compare"
      around={{ area, x: menu.x, y: menu.y }}
      sections={compareSections(system, close)}
      byKey={menu.by === 'key'}
      onClose={close}
    />
  );
}
