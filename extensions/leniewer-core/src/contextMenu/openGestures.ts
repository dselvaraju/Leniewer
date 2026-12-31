import { utilities } from '@cornerstonejs/tools';
import { rememberFirstTouch } from '../rendering/firstTouch';
import { ringFits } from './ringMath';
import { ViewportMenu, viewportMenuStore } from './viewportMenuStore';

const CLICK_PX = 4;
const LONG_PRESS = { ms: 500, px: 10 };
/** How near counts as on a measurement: for the pointer as in the engine, for a finger more. */
const NEAR = { mouse: 5, touch: 24 };

const CONTROLS = 'button, input, textarea, select, a, [role=slider], [role=dialog]';
const paneAt = (target: EventTarget | null) => ((target as Element)?.closest?.(CONTROLS) ? null : (target as Element)?.closest?.<HTMLElement>('[data-cy=viewport-grid] > *')) ?? null;
export const imageArea = () => document.querySelector('.lw-panes')!.getBoundingClientRect();

/** Opens the tool ring on a right-click, a long press, the menu key or Shift F10. A right-drag stays zoom. */
export function installOpenGestures({ servicesManager, commandsManager }: any): () => void {
  const { viewportGridService, displaySetService } = servicesManager.services;
  const idOf = (pane: HTMLElement): string | undefined => [...viewportGridService.getState().viewports.keys()][[...pane.parentElement!.children].indexOf(pane)];
  // PDF and video keep the browser's own menu.
  const hasOwnMenu = (pane: HTMLElement) =>
    (viewportGridService.getState().viewports.get(idOf(pane))?.displaySetInstanceUIDs ?? []).some((uid: string) => ['pdf', 'video'].includes(displaySetService.getDisplaySetByUID(uid)?.leniewerItem?.kind));

  const open = (pane: HTMLElement, x: number, y: number, by: ViewportMenu['by']) => {
    const viewportId = idOf(pane);
    if (!viewportId) return;
    if (viewportGridService.getActiveViewportId() !== viewportId) viewportGridService.setActiveViewportId(viewportId);
    const element = pane.querySelector<HTMLDivElement>('[data-viewportid]');
    if (element && by !== 'key') {
      const box = element.getBoundingClientRect();
      const nearbyToolData = utilities.getAnnotationNearPoint(element, [x - box.left, y - box.top], NEAR[by]);
      if (nearbyToolData) {
        const event = { detail: { element, viewportId, currentPoints: { client: [x, y] } } };
        commandsManager.runCommand('showCornerstoneContextMenu', { requireNearbyToolData: true, menuId: 'measurementsContextMenu', nearbyToolData, event });
        return;
      }
    }
    viewportMenuStore.open({ show: ringFits(imageArea()) ? 'ring' : 'list', x, y, viewportId, by, held: by === 'touch' });
  };

  type Press = { pane: HTMLElement; id: number; x: number; y: number; timer?: number; opened?: boolean };
  let press: Press | undefined;
  const drop = () => {
    window.clearTimeout(press?.timer);
    press = undefined;
  };

  const down = (e: PointerEvent) => {
    const busy = press && !e.isPrimary; // a second finger
    drop();
    const pane = paneAt(e.target);
    if (busy || !e.isPrimary || !pane || hasOwnMenu(pane)) return;
    const mouse = e.pointerType === 'mouse';
    if (e.button !== (mouse ? 2 : 0)) return;
    press = { pane, id: e.pointerId, x: e.clientX, y: e.clientY };
    if (mouse) return;
    const undoTouch = rememberFirstTouch();
    press.timer = window.setTimeout(() => {
      const { x, y } = press!;
      press!.opened = true;
      const element = pane.querySelector<HTMLDivElement>('[data-viewportid]');
      if (element) undoTouch(element);
      open(pane, x, y, 'touch');
    }, LONG_PRESS.ms);
  };
  const move = (e: PointerEvent) => {
    if (!press || press.opened || e.pointerId !== press.id) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > (e.pointerType === 'mouse' ? CLICK_PX : LONG_PRESS.px)) drop();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== press?.id) return;
    const { pane, x, y } = press;
    drop();
    if (e.type === 'pointerup' && e.pointerType === 'mouse') open(pane, x, y, 'mouse');
  };
  // Once the ring is open, the finger moves in it and no longer on the image.
  const holdBack = (e: Event) => press?.opened && e.stopPropagation();

  const noNativeMenu = (e: MouseEvent) => {
    const pane = paneAt(e.target);
    if (pane && !hasOwnMenu(pane)) e.preventDefault();
  };

  const key = (e: KeyboardEvent) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
    const held = document.activeElement;
    const onImages = !held || held === document.body || !!held.closest('.lw-panes');
    if (!onImages || document.querySelector('[role=dialog], [role=menu]')) return;
    const at = [...viewportGridService.getState().viewports.keys()].indexOf(viewportGridService.getActiveViewportId());
    const pane = document.querySelector('[data-cy=viewport-grid]')?.children[at] as HTMLElement | undefined;
    if (!pane || hasOwnMenu(pane)) return;
    e.preventDefault();
    e.stopPropagation();
    const box = pane.getBoundingClientRect();
    open(pane, box.left + box.width / 2, box.top + box.height / 2, 'key');
  };

  const on: [string, (e: any) => void][] = [
    ['pointerdown', down],
    ['pointermove', move],
    ['pointerup', up],
    ['pointercancel', up],
    ['touchmove', holdBack],
    ['mousemove', holdBack],
    ['contextmenu', noNativeMenu],
    ['keydown', key],
  ];
  on.forEach(([type, fn]) => window.addEventListener(type, fn, true));
  return () => {
    drop();
    on.forEach(([type, fn]) => window.removeEventListener(type, fn, true));
  };
}
