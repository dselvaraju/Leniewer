import { useEffect, useRef } from 'react';
import { viewportMenuStore } from './viewportMenuStore';

/** While a menu is open on an image, no key reaches the image. `move` gives the item a key goes to. */
export function useMenuKeys(move: (key: string) => void) {
  const latest = useRef(move);
  latest.current = move;
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.type !== 'keydown') return;
      // The browser's own keys and Find a tool.
      if ((e.ctrlKey || e.metaKey) && !['Control', 'Meta'].includes(e.key)) return viewportMenuStore.close();
      if (/^(Arrow.*|Home|End|Tab)$/.test(e.key)) e.preventDefault();
      latest.current(e.key);
    };
    const types = ['keydown', 'keypress', 'keyup'] as const;
    types.forEach(t => window.addEventListener(t, on, true));
    return () => types.forEach(t => window.removeEventListener(t, on, true));
  }, []);
}
