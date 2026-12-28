import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../ui';
import { canDrawImages } from '../nonImage/graphics';
import { explainedElsewhere, FAULT, noticeText } from './noticeText';

type Raised = { id: string | number; title?: string; message?: string; type?: string; duration?: number };

const MAX_SHOWN = 4;
let notify: ((n: Omit<Raised, 'id'>) => void) | undefined;

/**
 * Short messages. While reading they stand in the left column, never over an
 * image; on other screens bottom right. Takes the place of the engine's own, which
 * offers technical details and a link to report the fault to the engine's
 * makers. The engine never removes an entry from `options`, so this does.
 */
export function LeniewerNotices({ options = [] }: { options?: Raised[] }) {
  const [gone, setGone] = useState<Set<unknown>>(new Set());
  const timers = useRef(new Map<unknown, number>());
  const dismiss = (...ids: unknown[]) => setGone(old => new Set([...old, ...ids]));

  // A repeated id is one message, latest wording.
  const current = [...new Map(options.map(o => [o.id, o])).values()].filter(o => !gone.has(o.id) && o.type !== 'loading');
  useEffect(() => {
    current.forEach(o => {
      if (timers.current.has(o.id)) return;
      const ms = Math.max(o.type === 'error' ? 10_000 : 3_000, o.duration || 0);
      timers.current.set(o.id, window.setTimeout(() => dismiss(o.id), ms));
    });
  });
  useEffect(() => () => timers.current.forEach(t => window.clearTimeout(t)), []);

  // Several faults with the same words are one message to the reader.
  const byText = new Map<string, Raised & { ids: unknown[] }>();
  current.forEach(o => {
    const text = noticeText(o);
    const key = `${text.title} ${text.message}`;
    byText.set(key, { ...o, ...text, ids: [...(byText.get(key)?.ids ?? []), o.id] });
  });
  const shown = [...byText.values()].slice(-MAX_SHOWN);

  const slot = useNoticeSlot();
  // The column may have to scroll: what has just been said stands at the top.
  if (slot) shown.reverse();
  const list = (
    <div className="lw-notices" data-in-column={!!slot} aria-live="polite">
      {shown.map(o => (
        <div key={o.id} className="lw-notice" data-type={o.type} role={o.type === 'error' ? 'alert' : 'status'} data-cy="lw-notice">
          <div>
            {o.title && <strong>{o.title}</strong>}
            {o.message && <div>{o.message}</div>}
          </div>
          <Button size="icon" icon="close" aria-label="Dismiss" onClick={() => dismiss(...o.ids)} />
        </div>
      ))}
    </div>
  );
  return slot ? createPortal(list, slot) : list;
}

/** Where the open screen has room for messages. */
let slotElement: HTMLElement | null = null;
const slotListeners = new Set<() => void>();
export const noticeSlot = (el: HTMLElement | null) => {
  slotElement = el;
  slotListeners.forEach(l => l());
};
const useNoticeSlot = () =>
  useSyncExternalStore(
    l => {
      slotListeners.add(l);
      return () => void slotListeners.delete(l);
    },
    () => slotElement
  );

let installed = false;

/** Before the engine draws anything: its notices and its catch-all for faults become Leniewer's. */
export function installNotices(uiNotificationService: any) {
  uiNotificationService.setServiceImplementation({ customComponent: LeniewerNotices });
  notify = n => uiNotificationService.show(n);
  if (installed) return;
  installed = true;
  const report = (error: unknown) => {
    // Without graphics every drawing step fails, and each viewport says so already.
    if (!canDrawImages() && /webgl|context|create proxy|GPU/i.test(String((error as any)?.message))) return;
    if (!explainedElsewhere(error)) notify?.({ ...FAULT, type: 'error' });
  };
  // First in line, so the engine's own listener never hears of it. The browser still logs the fault.
  window.addEventListener('error', e => {
    e.stopImmediatePropagation();
    report(e.error);
  });
  window.addEventListener('unhandledrejection', e => {
    e.stopImmediatePropagation();
    e.preventDefault();
    console.warn('Unhandled rejection', e.reason);
    report(e.reason);
  });
}
