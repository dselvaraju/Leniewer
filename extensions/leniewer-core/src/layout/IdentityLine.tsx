import React, { useEffect, useRef } from 'react';
import { Button, Icon } from '../ui';
import { noticeSlot } from '../errors/notices';
import { BackToWorklist, warningsOf } from './IdentityCapsule';
import { StudyBanner } from './useStudyBanner';

/**
 * The capsule in one line, for the focus view and for narrow windows: whose
 * images these are, every warning and the regulatory label. It wraps and
 * never cuts. Messages stand under it, not over an image.
 */
export function IdentityLine({
  banner,
  opening,
  regulatoryLabel,
  hint,
  onWorklist,
  onShowPanels,
  onWarning,
}: {
  banner: StudyBanner;
  opening: boolean;
  regulatoryLabel: string;
  /** The key that brings the panels back. */
  hint: string;
  onWorklist?: () => void;
  onShowPanels?: () => void;
  onWarning: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const { style } = document.body;
    const observer = new ResizeObserver(([entry]) => style.setProperty('--lw-line-h', `${Math.ceil(entry.contentRect.height)}px`));
    observer.observe(ref.current!);
    return () => {
      observer.disconnect();
      style.removeProperty('--lw-line-h');
    };
  }, []);
  return (
    <header ref={ref} className="lw-line lw-on-black" data-region="capsule">
      <div className="lw-line-row" data-cy={banner.patientName ? 'leniewer-patient-banner' : undefined}>
        {onWorklist && <BackToWorklist onClick={onWorklist} />}
        {banner.patientName ? (
          <>
            <h1 data-cy="lw-banner-name">{banner.patientName}</h1>
            <span className="lw-id" data-cy="lw-banner-id">{banner.patientId === 'No ID' ? 'No ID' : `ID ${banner.patientId}`}</span>
            <span data-cy="lw-banner-born">{banner.born === 'No birth date' ? banner.born : `Born ${banner.born}`}</span>
            {banner.ageAndSex && <span data-cy="lw-banner-age">{banner.ageAndSex}</span>}
          </>
        ) : (
          <span className="lw-line-empty" data-cy="lw-banner-empty">
            {opening ? 'Opening study…' : banner.currentMissing ? 'Current study not loaded' : 'No study open'}
          </span>
        )}
        {warningsOf(banner).map(w => (
          <button key={w.cy} type="button" className="lw-warn-chip" data-cy={w.cy} onClick={onWarning}>
            <Icon name="warning" size={16} />
            <span>{w.text}</span>
          </button>
        ))}
        <span className="lw-line-label" data-cy="leniewer-regulatory-label">{regulatoryLabel}</span>
        {onShowPanels && (
          <Button variant="secondary" onClick={onShowPanels} data-cy="lw-show-panels">
            Show panels{hint && ` (${hint})`}
          </Button>
        )}
      </div>
      <div className="lw-notice-slot" ref={noticeSlot} />
    </header>
  );
}
