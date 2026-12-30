import React, { useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Icon, ScanLine } from '../ui';
import { Asked, keyOf, Picture, StudyPictures, withoutImages } from './studyPictures';

export const PicturesContext = React.createContext<StudyPictures | null>(null);
const NOTHING: Picture = { kind: 'idle' };

/** The picture as it is now, asked for while `on`. */
export function usePicture(asked: Asked | null, on: boolean, urgent = false): Picture {
  const pictures = useContext(PicturesContext);
  const key = asked ? keyOf(asked) : '';
  const picture = useSyncExternalStore(
    useCallback(l => (pictures && key ? pictures.subscribe(key, l) : () => {}), [pictures, key]),
    () => (pictures && key ? pictures.get(key) : NOTHING)
  );
  useEffect(() => {
    if (pictures && asked && on) return pictures.want(asked, urgent);
  }, [pictures, key, on, urgent]); // eslint-disable-line react-hooks/exhaustive-deps
  return picture;
}

const INSTEAD: Record<string, [icon: string, word: string]> = { ECG: ['ecg', 'ECG'], HD: ['ecg', 'ECG'], SR: ['leniewer-report', 'Report'], DOC: ['document', 'PDF'] };
/** What stands where a picture can't be. */
export const instead = (modality: string): [icon: string, word: string] => INSTEAD[modality.toUpperCase()] ?? ['image-off', 'No images'];

/** Whether the element is on screen, or one screen below. */
function useNear(ref: React.RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root: ref.current?.closest('[data-lw-scroller]') ?? null, rootMargin: '0px 0px 100% 0px' });
    if (ref.current) watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref]);
  return near;
}

/** The small picture of a study or a series: a whole image on black, or in words why there is none. */
export function Thumb({ study, series, modalities, empty = false }: { study: string; series?: string; modalities: string; /** Known to hold no images at all. */ empty?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useNear(ref);
  const none = empty ? '' : withoutImages(modalities);
  const picture = usePicture(none === undefined ? { study, series, size: 160 } : null, near);
  const what = none ?? (picture.kind === 'none' ? picture.what : undefined);
  const letters = modalities.split(/[\\/,\s]+/).filter(Boolean).slice(0, 2).join(' ');
  const [icon, word] = instead(what ?? '');
  const kind = what !== undefined ? 'none' : picture.kind;
  return (
    <div className="lw-thumb" ref={ref} data-kind={kind} data-cy="lw-study-picture">
      {kind === 'none' ? (
        <>
          <Icon name={icon} size={20} />
          <span>{word}</span>
        </>
      ) : picture.kind === 'shown' ? (
        <img src={picture.url} alt="" draggable={false} />
      ) : picture.kind === 'failed' ? (
        <>
          <Icon name="image-off" size={20} />
          <span>No picture</span>
        </>
      ) : (
        <>
          <span className="lw-thumb-letters">{letters}</span>
          {picture.kind === 'loading' && <ScanLine label="Loading picture" />}
        </>
      )}
    </div>
  );
}
