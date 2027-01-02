import React, { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { RELATION_ICON } from '../overlays/studyTag';
import { Icon, ScanLine } from '../ui';
import { useNear } from '../ui/useNear';
import { RELATION_LABEL, StudyRelation } from '../worklist/patientMatch';
import { findingPictures, ImageRef } from './findingPictures';
import { Finding } from './findings';

type Words = {
  label: string;
  values?: string[];
  where?: string;
  /** What is out of the ordinary, on a line of its own. */
  note?: string;
  /** Of a study that is not the current one. */
  relation?: StudyRelation;
};

/** What a finding is called, its values as drawn on the image, and where it is. */
export function FindingWords({ label, values = [], where, note, relation }: Words) {
  return (
    <span className="lw-finding-text">
      <span className="lw-finding-label">{label}</span>
      {values.length > 0 && (
        <span className="lw-finding-values" data-cy="lw-finding-values" data-many={values.length > 2}>
          {values.map(v => (
            <span key={v}>{v}</span>
          ))}
        </span>
      )}
      {(relation || where) && (
        <span className="lw-finding-where">
          {relation && (
            <span className="lw-rel lw-finding-tag" data-relation={relation} data-cy="lw-finding-tag">
              <Icon name={RELATION_ICON[relation]} size={13} />
              {RELATION_LABEL[relation]}
            </span>
          )}
          {where}
        </span>
      )}
      {note && <span className="lw-finding-note" data-cy="lw-finding-note">{note}</span>}
    </span>
  );
}

const NOTHING = { kind: 'failed' } as const;

/** The picture as it is now, asked for while `near`. Without an image to ask for there is none. */
function usePicture(image: ImageRef | undefined, near: boolean) {
  const pictures = findingPictures();
  const key = image && pictures.keyOf(image);
  const picture = useSyncExternalStore(
    useCallback(l => (key ? pictures.subscribe(key, l) : () => {}), [pictures, key]),
    () => (key ? pictures.get(key) : NOTHING)
  );
  useEffect(() => {
    if (image && near) return pictures.want(image);
  }, [pictures, key, near]); // eslint-disable-line react-hooks/exhaustive-deps
  return { picture, retry: image && (() => pictures.retry(image)) };
}

type RowProps = Words & {
  /** The image to show; 'plane' for what lies on no stored image. */
  image?: ImageRef | 'plane';
  /** Where on the picture, as parts of its side. */
  mark?: [number, number];
  title?: string;
  /** What a press does, for screen readers: "Go to ...". */
  onPress: () => void;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>;

/** A finding or key image with its picture. `children`: what else can be done with it, over the right end. */
export function PictureRow({ label, values = [], where, note, relation, image, mark, title, onPress, children, ...div }: RowProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const near = useNear(ref);
  const plane = image === 'plane';
  const { picture, retry } = usePicture(plane ? undefined : image, near);
  const kind = plane ? 'plane' : picture.kind;
  const notes = [note, kind === 'failed' && 'Image not loaded'].filter(Boolean).join('. ');
  return (
    <div {...div} className="lw-finding lw-finding-row">
      <button type="button" className="lw-finding-main" onClick={onPress} title={title} aria-label={`Go to ${[label, relation && RELATION_LABEL[relation], where, ...values, title, notes].filter(Boolean).join(', ')}`}>
        <span ref={ref} className="lw-finding-pic" data-kind={kind} data-cy="lw-finding-picture" title={picture.kind === 'shown' ? "Shown in the image's own window" : undefined}>
          {picture.kind === 'shown' && <img src={picture.url} alt="" draggable={false} />}
          {picture.kind === 'shown' && mark && <i className="lw-finding-mark" data-cy="lw-finding-mark" style={{ left: `${mark[0] * 100}%`, top: `${mark[1] * 100}%` }} />}
          {picture.kind === 'loading' && <ScanLine label="Loading picture" />}
          {plane ? <Icon name="g-planes" size={24} /> : kind === 'failed' && <Icon name="warning" size={20} />}
        </span>
        <FindingWords label={label} values={values} where={where} note={notes} relation={relation} />
      </button>
      {kind === 'failed' && retry && <button type="button" className="lw-finding-again" aria-label="Image not loaded. Try again" title="Try again" data-cy="lw-finding-again" onClick={retry} />}
      {children && <span className="lw-finding-acts">{children}</span>}
    </div>
  );
}

/** The image of a finding, for its picture. */
export function imageOf({ studyUid, sopInstanceUid, frameNumber, imageId }: Pick<Finding, 'studyUid' | 'sopInstanceUid' | 'frameNumber' | 'imageId'>): RowProps['image'] {
  if (!sopInstanceUid) return 'plane';
  return imageId ? { studyUid, sopInstanceUid, frameNumber, imageId } : undefined;
}

type FindingRowProps = {
  finding: Finding;
  selected?: boolean;
  /** Name the image as the report does, not by its place in the pane. */
  asWritten?: boolean;
  onPress: () => void;
  children?: React.ReactNode;
};

export function FindingRow({ finding: f, selected, asWritten, onPress, children }: FindingRowProps) {
  const image = imageOf(f);
  const number = asWritten ? f.where : f.image && `${f.label ? 'image' : 'Image'} ${f.image}`;
  return (
    <PictureRow
      data-cy="lw-finding"
      data-selected={!!selected}
      data-hidden={!f.visible}
      label={f.label || f.tool}
      values={f.values}
      where={[f.label && f.tool, image !== 'plane' && number].filter(Boolean).join(', ')}
      note={[image === 'plane' && 'Drawn on a plane, no stored image', !f.visible && 'Hidden, not in the report'].filter(Boolean).join('. ')}
      relation={f.relation === 'current' ? undefined : f.relation}
      image={image}
      mark={f.mark}
      title={f.seriesName}
      onPress={onPress}
    >
      {children}
    </PictureRow>
  );
}
