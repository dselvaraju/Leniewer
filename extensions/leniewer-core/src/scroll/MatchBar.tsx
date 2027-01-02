import React, { useEffect, useSyncExternalStore } from 'react';
import { keyOf } from '../toolbar/labels';
import { Button } from '../ui';
import { scrollTogether } from './follower';
import { REASON } from './words';

/** Between the panes and the dock while the reader matches slices, never on an image. */
export function MatchBar({ hotkeysManager }: { hotkeysManager: any }) {
  useSyncExternalStore(scrollTogether.subscribe, scrollTogether.getVersion);
  const now = scrollTogether.matching();
  const isOpen = !!now;
  useEffect(() => {
    if (!isOpen) return undefined;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[role=dialog], [role=menu]')) return;
      e.preventDefault();
      e.stopPropagation();
      scrollTogether.cancelMatching();
    };
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [isOpen]);
  if (!now) return null;
  const key = keyOf(hotkeysManager, 'leniewer.matchSlices');
  return (
    <div className="lw-match-bar" role="group" aria-label="Match slices" data-cy="lw-match-bar" onMouseDown={e => e.preventDefault()}>
      <span>
        {now.slices.length > 1 ? 'Scroll each pane to the same place, then match.' : 'No pane to match with this one.'}{' '}
        {now.slices.length > 1 && <b className="lw-mono" data-cy="lw-match-slices">{now.slices.map(s => `${s.name} ${s.image}`).join(' · ')}</b>}
        {now.left.length > 0 && <small data-cy="lw-match-left"> Not matched: {now.left.map(l => `pane ${l.pane}, ${REASON[l.why]}`).join('; ')}.</small>}
      </span>
      {now.slices.length > 1 && (
        <Button variant="primary" disabled={!now.ready} onClick={() => scrollTogether.match()} data-cy="lw-match-do">
          {now.ready ? 'Match these slices' : 'Waiting for the images'}
          {now.ready && key && <kbd className="lw-kbd">{key}</kbd>}
        </Button>
      )}
      <Button variant="secondary" onClick={() => scrollTogether.cancelMatching()} data-cy="lw-match-cancel">Cancel</Button>
    </div>
  );
}
