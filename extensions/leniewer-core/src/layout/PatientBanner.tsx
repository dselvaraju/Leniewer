import React, { useLayoutEffect, useRef } from 'react';
import { StudyBanner } from './useStudyBanner';

const Field = ({ label, value, className = 'shrink-0' }: { label: string; value: string; className?: string }) =>
  value ? (
    <div className={`flex items-baseline gap-1.5 whitespace-nowrap ${className}`}>
      <span className="text-muted-foreground text-[12px]">{label}</span>
      <span className="text-foreground truncate text-[13px] font-medium">{value}</span>
    </div>
  ) : null;

/**
 * Always-visible patient and study identification. Clinical viewers keep this
 * on screen at all times so the reader never loses track of whose images are open.
 * Name, ID, birth date and sex take as many rows as they need; a long name wraps and is never cut. The rest gets
 * what is left of the last row; what does not fit there is left out whole,
 * from the end: description, accession, then the counts.
 */
export function PatientBanner({ banner, opening }: { banner: StudyBanner; opening: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  // The viewports below give up or take back the space of a row.
  useLayoutEffect(() => {
    const now = box.current?.closest('header')?.offsetHeight ?? 0;
    if (height.current && now && now !== height.current) window.dispatchEvent(new Event('resize'));
    height.current = now || height.current;
  }, [banner]);
  if (!banner.patientName) {
    return <div className="text-muted-foreground text-[13px]" data-cy="lw-banner-empty">{opening ? 'Opening study…' : banner.currentMissing ? 'Current study not loaded' : 'No study open'}</div>;
  }
  return (
    <div ref={box} className="flex min-w-0 flex-wrap items-center gap-y-0.5 [&>*]:mr-4" data-cy="leniewer-patient-banner">
      {banner.twoPeople && (
        <span className="lw-chip lw-chip--warning shrink-0 font-semibold" data-cy="lw-two-people">More than one patient in this study</span>
      )}
      {banner.detailsDiffer && (
        <span className="lw-chip lw-chip--warning shrink-0 font-semibold" data-cy="lw-details-differ">Patient details differ between series</span>
      )}
      {banner.mixedPatients && (
        <span className="lw-chip lw-chip--warning shrink-0 font-semibold">Multiple patients</span>
      )}
      {banner.unconfirmedPatient && (
        <span className="lw-chip lw-chip--warning shrink-0 font-semibold" data-cy="lw-patient-unconfirmed">Patient not confirmed</span>
      )}
      <span className="text-foreground min-w-0 max-w-full break-words text-[17px] font-semibold leading-[22px]" data-cy="lw-banner-name">{banner.patientName}</span>
      <Field label="MRN" value={banner.patientId} />
      <Field label="DOB" value={[banner.dob, banner.age && `(${banner.age})`].filter(Boolean).join(' ')} />
      <Field label="Sex" value={banner.sex} />
      <div className="flex h-[22px] w-0 min-w-[130px] flex-1 flex-wrap items-center gap-x-4 overflow-hidden">
        <Field label="Date" value={banner.studyDate} />
        {banner.priorsCount > 0 && (
          <span className="lw-chip lw-chip--prior shrink-0" data-cy="leniewer-prior-chip">
            {banner.priorsCount} prior{banner.priorsCount > 1 ? 's' : ''}
          </span>
        )}
        <Field label="Acc" value={banner.accession} />
        <Field label={banner.modalities || 'Study'} value={banner.studyDescription} className="min-w-0 flex-[1_1_120px]" />
      </div>
    </div>
  );
}
