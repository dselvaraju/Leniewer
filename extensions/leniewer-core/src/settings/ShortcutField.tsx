import React, { useState } from 'react';
import { formatKeys } from '../toolbar/labels';
import { Icon } from '../ui';

/**
 * One shortcut row: the command name and its keys, shown as short glyphs.
 * Click the keys, then press the new combination. Keys that do something else
 * as well are said to.
 */
export function ShortcutField({ label, value, onChange, hotkeys, sharedWith = [] }: { label: string; value: any; onChange: (keys: string) => void; hotkeys: any; sharedWith?: string[] }) {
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
    <div className="lw-shortcut-row" data-shared={sharedWith.length > 0}>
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
      {sharedWith.length > 0 && !recording && (
        <span className="lw-shortcut-shared" role="alert" data-cy="settings-shortcut-shared">
          <Icon name="warning" size={14} />
          {`${formatKeys(value)} is also ${sharedWith.join(' and ')}. Only one of them will work.`}
        </span>
      )}
    </div>
  );
}
