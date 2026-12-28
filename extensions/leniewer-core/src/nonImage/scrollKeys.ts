import type { KeyboardEvent } from 'react';

const KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/** Lets a focused document or recording scroll by keyboard, ahead of the image shortcuts on the same keys. */
export function keepNavigationKeys(e: KeyboardEvent) {
  if (KEYS.has(e.key)) e.stopPropagation();
}
