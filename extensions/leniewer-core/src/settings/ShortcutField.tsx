import React, { useState } from 'react';

const GLYPHS: Record<string, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  pageup: 'PgUp',
  pagedown: 'PgDn',
  backspace: '⌫',
  enter: 'Enter',
  esc: 'Esc',
  space: 'Space',
  home: 'Home',
  end: 'End',
  ctrl: 'Ctrl',
  shift: 'Shift',
  alt: 'Alt',
  meta: '⌘',
};

/** 'ctrl+y' → 'Ctrl+Y', 'pagedown' → 'PgDn', 'down' → '↓'. */
export function formatKeys(keys?: string | string[]) {
  const s = Array.isArray(keys) ? keys.join('+') : keys ?? '';
  if (!s) return '';
  // '+' is itself a key ('+', 'shift++'): split only on separators between keys.
  const parts = s === '+' ? ['+'] : s.endsWith('++') ? [...s.slice(0, -2).split('+'), '+'] : s.split('+');
  return parts
    .map(k => {
      if (!k) return '+';
      return GLYPHS[k.toLowerCase()] ?? (k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1));
    })
    .join('+');
}

/**
 * One shortcut row: the command name and its keys, shown as short glyphs.
 * Click the keys, then press the new combination.
 */
export function ShortcutField({ label, value, onChange, hotkeys }) {
  const [recording, setRecording] = useState(false);
  const start = () => {
    setRecording(true);
    hotkeys?.pause?.();
    hotkeys?.startRecording?.();
    hotkeys?.record?.((sequence: string[]) => {
      hotkeys?.unpause?.();
      setRecording(false);
      onChange(sequence.join('+'));
    });
  };
  const stop = () => {
    if (!recording) return;
    setRecording(false);
    hotkeys?.stopRecord?.();
    hotkeys?.unpause?.();
  };
  return (
    <div className="lw-shortcut-row">
      <span>{label}</span>
      <button
        type="button"
        data-cy="settings-shortcut"
        onClick={start}
        onBlur={stop}
        className="lw-shortcut-key"
        data-recording={recording}
      >
        {recording ? 'Press keys…' : formatKeys(value) || '—'}
      </button>
    </div>
  );
}
