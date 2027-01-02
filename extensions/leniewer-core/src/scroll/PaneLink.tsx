import React, { useSyncExternalStore } from 'react';
import { Icon, Tip } from '../ui';
import { scrollTogether } from './follower';
import { paneWords } from './words';

const useScroll = () => useSyncExternalStore(scrollTogether.subscribe, scrollTogether.getVersion);

/** In the corner of a pane: what is true of it while the switch is on. */
export function TogetherText({ viewportId }: { viewportId: string }) {
  useScroll();
  const says = scrollTogether.saysOf(viewportId);
  if (!says) return null;
  const [long, short] = paneWords(says);
  return (
    <span data-part="together" data-state={says.state} data-cy="lw-together" title={long}>
      <Icon name="link" size={12} />
      <span className="lw-long">{long}</span>
      <span className="lw-short">{short}</span>
    </span>
  );
}

/** For a screen reader: the words of the active pane, when they change. */
export function TogetherAloud() {
  useScroll();
  const says = scrollTogether.saysOfActive();
  return <span className="lw-sr-only" role="status" data-cy="lw-together-aloud">{says ? paneWords(says)[0] : ''}</span>;
}

/** At the foot of the rail, outside the image: this pane scrolls with the others, or alone. */
export function LinkButton({ viewportId, number }: { viewportId: string; number: number }) {
  useScroll();
  if (!scrollTogether.on() || scrollTogether.isPlanes()) return null;
  const isAlone = scrollTogether.isAlone(viewportId);
  const says = scrollTogether.saysOf(viewportId);
  return (
    <Tip side="left" content={`${isAlone ? 'Scroll this pane with the others' : 'Scroll this pane alone'}${says ? `. ${paneWords(says)[0]}` : ''}`}>
      <button
        type="button"
        className="lw-rail-link"
        aria-pressed={!isAlone}
        aria-label={`Pane ${number} scrolls with the others`}
        data-cy="lw-rail-link"
        onMouseDown={e => e.preventDefault()}
        onClick={() => scrollTogether.toggleAlone(viewportId)}
      >
        <Icon name="link" size={14} />
      </button>
    </Tip>
  );
}
