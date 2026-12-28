import React from 'react';
import { StudyBanner } from './useStudyBanner';

const Field = ({ label, value }: { label: string; value: string }) =>
  value ? (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
      <span className="text-muted-foreground text-[12px]">{label}</span>
      <span className="text-foreground text-[13px] font-medium">{value}</span>
    </div>
  ) : null;

/**
 * Always-visible patient and study identification. Clinical viewers keep this
 * on screen at all times so the reader never loses track of whose images are open.
 */
export function PatientBanner({ banner, opening }: { banner: StudyBanner; opening: boolean }) {
  if (!banner.patientName) {
    return <div className="text-muted-foreground text-[13px]">{opening ? 'Opening study…' : 'No study open'}</div>;
  }
  return (
    <div className="flex min-w-0 items-center gap-5 overflow-hidden" data-cy="leniewer-patient-banner">
      {banner.mixedPatients && (
        <span className="lw-chip lw-chip--warning font-semibold">Multiple patients</span>
      )}
      <span className="text-foreground truncate text-[17px] font-semibold">{banner.patientName}</span>
      <Field label="MRN" value={banner.patientId} />
      <Field label="DOB" value={[banner.dob, banner.age && `(${banner.age})`].filter(Boolean).join(' ')} />
      <Field label="Sex" value={banner.sex} />
      <span className="bg-border h-5 w-px" />
      <Field label={banner.modalities || 'Study'} value={banner.studyDescription} />
      <Field label="Date" value={banner.studyDate} />
      <Field label="Acc" value={banner.accession} />
      {banner.priorsCount > 0 && (
        <span className="lw-chip lw-chip--prior" data-cy="leniewer-prior-chip">
          {banner.priorsCount} prior{banner.priorsCount > 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
}
