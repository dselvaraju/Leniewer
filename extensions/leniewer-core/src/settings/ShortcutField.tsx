import React, { useState } from 'react';
import { formatKeys } from '../toolbar/labels';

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
