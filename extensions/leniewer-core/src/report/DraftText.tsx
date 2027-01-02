import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from '../ui';
import { Text, together } from './drafts';
import { reportStore } from './reportStore';

/** "14:05", with the day where it is another one. */
export function whenOf(at: number): string {
  const d = new Date(at);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${time}`;
}

type Props = { studyUid: string; field: keyof Text; label: string; rows: number; placeholder: string };

/** A field of the report. Another window may change its text while the reader's caret is in it. */
export function DraftText({ studyUid, field, label, rows, placeholder }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const typed = useRef<string>(undefined);
  const value = reportStore.get(studyUid)[field];

  // Where the caret is before the new text is put in.
  const box = ref.current;
  const caret: [number, number] = [box?.selectionStart ?? 0, box?.selectionEnd ?? 0];
  // The browser puts the caret at the end of a text that it did not see typed.
  useLayoutEffect(() => {
    if (typed.current !== undefined && typed.current !== value && document.activeElement === ref.current) ref.current?.setSelectionRange(...caret);
    typed.current = value;
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => reportStore.hold(false), []);

  return (
    <textarea
      ref={ref}
      aria-label={label}
      data-cy={`leniewer-report-${field}`}
      className="lw-textarea"
      rows={rows}
      value={value}
      placeholder={placeholder}
      onCompositionStart={() => reportStore.hold(true)}
      onCompositionEnd={() => reportStore.hold(false)}
      onBlur={() => reportStore.hold(false)}
      onChange={e => {
        typed.current = e.target.value;
        reportStore.edit(studyUid, { [field]: e.target.value });
      }}
    />
  );
}

/** Two windows wrote without knowing of each other. Nothing is lost, and nothing is saved until the reader chose. */
export function TwoTexts({ studyUid }: { studyUid: string }) {
  const texts = reportStore.texts(studyUid);
  const mineFirst = [...texts].sort((a, b) => Number(b.mine) - Number(a.mine));
  const others = (chosen: Text) => together(mineFirst.filter(t => t !== chosen));
  return (
    <section className="lw-two-texts" role="group" aria-label="Two texts" data-cy="lw-two-texts">
      <h3 tabIndex={-1} role="alert">This report was changed in two windows. Both texts are kept. Choose one before saving.</h3>
      {mineFirst.map(t => (
        <div key={`${t.window}.${t.n}`} className="lw-two-texts-one" data-cy="lw-two-texts-one">
          <b>{t.mine ? 'In this window' : `In ${texts.some(o => o.mine) ? 'the other window' : 'a window'}, ${whenOf(t.at)}`}</b>
          <span>Findings</span>
          <p>{t.findings || 'None.'}</p>
          <span>Impression</span>
          <p>{t.impression || 'None.'}</p>
          <Button variant="secondary" onClick={() => reportStore.choose(studyUid, t, others(t))} data-cy="lw-two-texts-keep">
            {t.mine ? 'Keep the text of this window' : texts.some(o => o.mine) ? 'Take the other text' : `Take the text of ${whenOf(t.at)}`}
          </Button>
        </div>
      ))}
      <Button variant="secondary" onClick={() => reportStore.choose(studyUid, together(mineFirst))} data-cy="lw-two-texts-both">
        Put both together
      </Button>
    </section>
  );
}

/** What became of the text through another window, or the browser. */
export function DraftNews({ studyUid }: { studyUid: string }) {
  const aside = reportStore.aside(studyUid);
  const changed = reportStore.changedElsewhere(studyUid);
  const now = reportStore.get(studyUid);
  return (
    <>
      {changed !== undefined && !aside && (
        <p className="lw-set-hint" role="status" data-cy="lw-draft-changed">
          Changed in another window, {whenOf(changed)}.
        </p>
      )}
      {aside && (
        <p className="lw-set-hint" data-cy="lw-draft-aside">
          The other text was put aside.{' '}
          <Button onClick={() => reportStore.choose(studyUid, aside, now)} data-cy="lw-draft-back">
            Bring it back
          </Button>
        </p>
      )}
      {reportStore.onlyHere(studyUid) && (
        <p className="lw-match-note" data-relation="unconfirmed" role="alert" data-cy="lw-draft-only-here">
          This text is kept in this window only. It is lost when the window closes.
        </p>
      )}
    </>
  );
}
