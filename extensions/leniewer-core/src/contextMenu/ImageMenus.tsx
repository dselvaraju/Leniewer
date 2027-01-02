import React from 'react';
import { useSystem } from '@ohif/core';
import { focusPanes } from '../layout/focus';
import { installOpenGestures } from './openGestures';
import { RingCompare, ToolRing } from './ToolRing';
import { ViewportMenu } from './ViewportMenu';
import { viewportMenuStore } from './viewportMenuStore';

const { close } = viewportMenuStore;

/** What opens on an image: the tool ring, and from it the list of all tools or the Compare menu. */
export function ImageMenus() {
  const { servicesManager, commandsManager } = useSystem() as any;
  const menu = React.useSyncExternalStore(viewportMenuStore.subscribe, viewportMenuStore.get);
  const open = !!menu;
  const pressed = React.useRef(false);

  React.useEffect(() => {
    const stop = installOpenGestures({ servicesManager, commandsManager });
    return () => (stop(), close());
  }, [servicesManager, commandsManager]);

  React.useEffect(() => {
    if (!open) return;
    pressed.current = false;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      close();
      focusPanes();
    };
    // The first call only says how large it is now.
    let known = false;
    const size = new ResizeObserver(() => (known ? close() : (known = true)));
    size.observe(document.querySelector('.lw-panes')!);
    const { viewportGridService, hangingProtocolService } = servicesManager.services;
    const subs = [
      viewportGridService.subscribe(viewportGridService.EVENTS.LAYOUT_CHANGED, close),
      hangingProtocolService.subscribe(hangingProtocolService.EVENTS.PROTOCOL_CHANGED, close),
    ];
    window.addEventListener('keydown', esc, true);
    window.addEventListener('resize', close);
    return () => {
      size.disconnect();
      subs.forEach(s => s.unsubscribe());
      window.removeEventListener('keydown', esc, true);
      window.removeEventListener('resize', close);
    };
  }, [open, servicesManager]);

  if (!menu) return null;
  const outside = (e: React.MouseEvent) => menu.show !== 'ring' && e.target === e.currentTarget && close();
  // The ground takes the press or the turn of the wheel that closes the menu, so that nothing else happens.
  return (
    <div
      className="lw-menu-ground"
      data-cy="lw-menu-ground"
      // Lifting the finger of the long press can count as a click where the menu has come.
      onPointerDownCapture={() => (pressed.current = true)}
      onClickCapture={e => e.detail > 0 && !pressed.current && e.stopPropagation()}
      onMouseDown={e => e.preventDefault()}
      onContextMenu={e => e.preventDefault()}
      onClick={outside}
      onAuxClick={outside}
      onWheel={e => (menu.show === 'ring' || e.target === e.currentTarget) && close()}
    >
      {menu.show === 'ring' ? <ToolRing menu={menu} /> : menu.show === 'list' ? <ViewportMenu menu={menu} /> : <RingCompare menu={menu} />}
    </div>
  );
}
