import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Enums, eventTarget, utilities as csUtils } from '@cornerstonejs/core';
import { keyImageStore } from '../keyImages/keyImageStore';
import { onGridChanged } from '../overlays/useStudyRelation';
import { LinkButton } from '../scroll/PaneLink';
import { keepFromImage } from './focus';
import { indexNow, isStack, RailData, readRail } from './railData';
import { indexToY, keyToIndex, pressedIndex, THUMB, yToIndex } from './railMath';

type Pane = { id: string; box: React.CSSProperties; stack: boolean };

const pct = (v = 0) => `${v * 100}%`;
/** From this many columns on the rail is narrower. */
const MANY_COLUMNS = 3;

/** Goes to an image the way the wheel does, so linked panes follow. */
function goTo(servicesManager: any, viewportId: string, imageIndex: number) {
  const { cornerstoneViewportService, cineService } = servicesManager.services;
  const element = cornerstoneViewportService.getCornerstoneViewport(viewportId)?.element;
  if (!element) return;
  if (cineService.getState().isCineEnabled) {
    cineService.stopClip(element, { viewportId });
    cineService.setCine({ id: viewportId, isPlaying: false });
  }
  csUtils.jumpToSlice(element, { imageIndex, debounceLoading: true });
}

/**
 * One rail beside each pane that holds a stack: where the shown image stands,
 * what has loaded, what failed, and where the findings and key images are.
 * It has its own room next to the image and never lies over it.
 */
function Rail({ pane, active, number, servicesManager, hotkeysManager }: { pane: Pane; active: boolean; number: number; servicesManager: any; hotkeysManager: any }) {
  const { cornerstoneViewportService, measurementService, viewportGridService } = servicesManager.services;
  const ref = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<RailData>();
  const [height, setHeight] = useState(0);
  const drag = useRef<number | null>(null);

  useEffect(() => {
    let frame = 0;
    let last = '';
    const read = () => {
      frame = 0;
      let next: RailData | undefined;
      try {
        next = readRail(cornerstoneViewportService.getCornerstoneViewport(pane.id), measurementService);
      } catch {
        // Between two layouts: the next picture drawn asks again.
      }
      const text = JSON.stringify(next ?? null);
      if (text === last) return;
      last = text;
      setData(next);
    };
    const soon = () => void (frame ||= requestAnimationFrame(read));
    let later = 0;
    // Hundreds of images can come in a second.
    const inAWhile = () => void (later ||= window.setTimeout(() => ((later = 0), soon()), 200));
    // Scrolling is told by the pane itself, before the image is there; that event does not name the pane.
    const onPane = (e: Event) => [(e as CustomEvent).detail?.viewportId, (e.target as HTMLElement)?.dataset?.viewportid].includes(pane.id) && soon();
    const E = Enums.Events;
    const paneEvents = [E.IMAGE_RENDERED, E.STACK_NEW_IMAGE, E.STACK_VIEWPORT_SCROLL, E.VOLUME_NEW_IMAGE, E.VIEWPORT_NEW_IMAGE_SET];
    paneEvents.forEach(name => document.addEventListener(name, onPane, true));
    const loadEvents = [E.IMAGE_LOADED, E.IMAGE_LOAD_FAILED];
    loadEvents.forEach(name => eventTarget.addEventListener(name, inAWhile));
    const M = measurementService.EVENTS;
    const subs = [M.MEASUREMENT_ADDED, M.RAW_MEASUREMENT_ADDED, M.MEASUREMENT_UPDATED, M.MEASUREMENT_REMOVED, M.MEASUREMENTS_CLEARED].map(ev => measurementService.subscribe(ev, soon));
    const stopKeys = keyImageStore.subscribe(soon);
    soon();
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(later);
      paneEvents.forEach(name => document.removeEventListener(name, onPane, true));
      loadEvents.forEach(name => eventTarget.removeEventListener(name, inAWhile));
      subs.forEach(s => s.unsubscribe());
      stopKeys();
    };
  }, [pane.id, cornerstoneViewportService, measurementService]);

  const shown = !!data;
  // Measured before the rail is on screen: with no height yet, a quick press went to the last image.
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    setHeight(ref.current.clientHeight);
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [shown]);

  if (!data) return null;
  const { count, index } = data;
  const top = (i: number, tall = height) => indexToY(i, count, tall);
  /** Read at every press and drag: a new size is told a moment later than it is there. */
  const tallNow = () => ref.current!.clientHeight;
  // A key held down is faster than the drawing, so steps are counted from where the pane is going.
  const now = () => indexNow(cornerstoneViewportService.getCornerstoneViewport(pane.id));
  const go = (i: number) => i !== now() && goTo(servicesManager, pane.id, i);
  const yOf = (e: React.PointerEvent) => e.clientY - ref.current!.getBoundingClientRect().top;

  return (
    <div
      ref={ref}
      className="lw-rail"
      role="slider"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={`Images of pane ${number}`}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-valuetext={`Image ${index + 1} of ${count}`}
      data-cy="lw-rail"
      data-viewport={pane.id}
      data-active={active}
      // A press with the mouse leaves the keyboard with the image.
      onMouseDown={e => e.preventDefault()}
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        if (!active) viewportGridService.setActiveViewportId(pane.id);
        const y = yOf(e);
        const tall = tallNow();
        const onThumb = Math.abs(y - top(index, tall)) <= THUMB;
        const to = pressedIndex(y, [...data.findings, ...data.keys].filter(m => !onThumb || m !== index), count, tall);
        const mark = [...data.findings, ...data.keys].includes(to) && Math.abs(top(to, tall) - y) <= 4;
        // Taken up by the thumb it does not jump, unless a mark was pressed.
        const from = onThumb && !mark ? index : to;
        drag.current = y - top(from, tall);
        go(from);
      }}
      onPointerMove={e => drag.current !== null && go(yToIndex(yOf(e) - drag.current, count, tallNow()))}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyPress={keepFromImage(hotkeysManager)}
      onKeyDown={e => {
        const to = keyToIndex(e.key, now(), count);
        if (to === undefined) return keepFromImage(hotkeysManager)(e);
        e.preventDefault();
        e.stopPropagation();
        go(to);
      }}
    >
      <span className="lw-rail-track" />
      {data.loaded.map(([from, to]) => (
        <span key={from} className="lw-rail-loaded" data-cy="lw-rail-loaded" style={{ top: from === 0 ? top(0) : top(from - 0.5), height: Math.max(1, top(to === count - 1 ? to : to + 0.5) - (from === 0 ? top(0) : top(from - 0.5))) }} />
      ))}
      {data.failed.map(i => (
        <span key={i} className="lw-rail-failed" data-cy="lw-rail-failed" style={{ top: top(i) }} />
      ))}
      {data.findings.map(i => (
        <span key={i} className="lw-rail-finding" data-cy="lw-rail-finding" data-image={i + 1} style={{ top: top(i) }} />
      ))}
      {data.keys.map(i => (
        <span key={i} className="lw-rail-key" data-cy="lw-rail-key" data-image={i + 1} style={{ top: top(i) }} />
      ))}
      <span className="lw-rail-thumb" style={{ top: top(index) }} />
    </div>
  );
}

/** The rails of all panes. While any pane holds a stack, every pane keeps the same room for one. */
export function SliceRails({ servicesManager, hotkeysManager }: { servicesManager: any; hotkeysManager: any }) {
  const { viewportGridService, displaySetService, cornerstoneViewportService } = servicesManager.services;
  const [{ panes, activeId }, setGrid] = useState<{ panes: Pane[]; activeId?: string }>({ panes: [] });
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let last = '';
    const read = () => {
      const state = viewportGridService.getState();
      const panes: Pane[] = [];
      state.viewports?.forEach((vp: any, id: string) => {
        const sets = (vp?.displaySetInstanceUIDs ?? []).map((uid: string) => displaySetService.getDisplaySetByUID(uid));
        const viewport = cornerstoneViewportService.getCornerstoneViewport(id);
        const flat = vp?.viewportOptions?.viewportType !== 'volume3d';
        panes.push({ id, box: { left: pct(vp.x), top: pct(vp.y), width: pct(vp.width ?? 1), height: pct(vp.height ?? 1) }, stack: flat && sets.some((ds: any) => isStack(ds, viewport)) });
      });
      const next = { panes, activeId: state.activeViewportId };
      const text = JSON.stringify(next);
      if (text === last) return;
      last = text;
      setGrid(next);
    };
    read();
    const stop = onGridChanged(viewportGridService, read);
    const { VIEWPORT_DATA_CHANGED } = cornerstoneViewportService.EVENTS;
    const sub = cornerstoneViewportService.subscribe(VIEWPORT_DATA_CHANGED, read);
    return () => {
      stop();
      sub.unsubscribe();
    };
  }, [viewportGridService, displaySetService, cornerstoneViewportService]);

  // Known before the first picture is drawn, so no image changes its size when its rail comes.
  const any = panes.some(p => p.stack);
  const columns = new Set(panes.map(p => p.box.left)).size;
  const room = !any ? 'none' : columns >= MANY_COLUMNS ? 'narrow' : 'wide';
  useLayoutEffect(() => {
    layer.current?.closest<HTMLElement>('.lw-panes')?.setAttribute('data-rails', room);
  }, [room]);

  return (
    <div ref={layer} className="lw-rails" data-single={panes.length === 1}>
      {any &&
        panes.map((p, i) => (
          <div key={p.id} className="lw-rail-pane" style={p.box}>
            {p.stack && (
              <>
                <Rail pane={p} number={i + 1} active={p.id === activeId} servicesManager={servicesManager} hotkeysManager={hotkeysManager} />
                <LinkButton viewportId={p.id} number={i + 1} />
              </>
            )}
          </div>
        ))}
    </div>
  );
}
