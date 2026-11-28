import React, { useEffect, useRef } from 'react';
import { Icon } from '../ui';

/**
 * Viewport prompt (Darkroom): the card the engine shows over one viewport when
 * it needs an answer, for example "save these measurements before opening
 * another study?". Same contract as the engine's notification component
 * (registered as the `ui.notificationComponent` customization), drawn with
 * the Leniewer kit and in Leniewer's words. Enter takes the primary action,
 * Esc or a click outside cancels.
 */

type Action = { type: 'primary' | 'secondary' | 'cancel' | string; text: string; value: unknown };

/** Engine wording -> Leniewer wording, for the prompts that reach a reader. */
const BUTTON_TEXT: Record<string, string> = {
  'No, discard previously tracked series & measurements': 'Discard',
  'No, do not ask again': 'Not for this series',
};

const ICONS: Record<string, string> = { success: 'check' };

export const LENIEWER_PROMPT_MESSAGES = {
  'viewportNotification.beginTrackingMessage': 'Keep measurements on this series?',
  'viewportNotification.trackNewSeriesMessage': 'Add this measurement to the current findings?',
  'viewportNotification.discardSeriesMessage': 'This series has unsaved findings. Save them before switching?',
  'viewportNotification.trackNewStudyMessage': 'Keep measurements on this series?',
  'viewportNotification.discardStudyMessage':
    'Findings stay with one study. Save the findings on the current study before measuring this one?',
  'viewportNotification.hydrateSRMessage': 'Load the measurements saved in this report?',
  'viewportNotification.hydrateRTMessage': 'Load these RT structures over the image?',
  'viewportNotification.hydrateSEGMessage': 'Load this segmentation over the image?',
  'viewportNotification.discardDirtyMessage': 'There are unsaved findings. Save them?',
};

export default function ViewportPrompt({
  id,
  message,
  type = 'info',
  actions = [],
  onSubmit,
  onOutsideClick,
  onKeyPress,
}: {
  id?: string;
  message: React.ReactNode;
  type?: string;
  actions?: Action[];
  onSubmit: (value: unknown) => void;
  onOutsideClick?: () => void;
  onKeyPress?: (e: KeyboardEvent) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const primary = actions.find(a => a.type === 'primary');
    const cancel = actions.find(a => a.type === 'cancel');
    const onKey = (e: KeyboardEvent) => {
      if (onKeyPress) onKeyPress(e);
      else if (e.key === 'Enter' && primary) onSubmit(primary.value);
      if (e.key === 'Escape') {
        if (cancel) onSubmit(cancel.value);
        else onOutsideClick?.();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutsideClick?.();
    };
    window.addEventListener('keydown', onKey);
    // Next tick, so the click that opened the prompt does not close it.
    const t = window.setTimeout(() => window.addEventListener('pointerdown', onDown), 0);
    ref.current?.querySelector<HTMLButtonElement>('[data-primary="true"]')?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
      window.clearTimeout(t);
    };
  }, [actions, onSubmit, onOutsideClick, onKeyPress]);

  if (!message) return null;
  const ordered = [...actions].sort((a, b) => rank(a.type) - rank(b.type));

  return (
    <div className="lw-vprompt-wrap">
      <div ref={ref} id={id} className="lw-vprompt" role="alertdialog" aria-live="polite" data-type={type} data-cy="lw-viewport-prompt">
        <Icon name={ICONS[type] ?? 'info'} size={18} className="lw-vprompt-icon" />
        <div className="lw-vprompt-msg">{message}</div>
        <div className="lw-vprompt-actions">
          {ordered.map(a => (
            <button
              key={a.text}
              type="button"
              className={`lw-btn ${a.type === 'primary' ? 'lw-btn--primary' : a.type === 'secondary' ? 'lw-btn--secondary' : ''}`}
              data-primary={a.type === 'primary'}
              data-cy={`lw-prompt-${a.type}`}
              onClick={() => onSubmit(a.value)}
            >
              {BUTTON_TEXT[a.text] ?? a.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function rank(type: string) {
  return type === 'cancel' ? 0 : type === 'secondary' ? 1 : 2;
}
