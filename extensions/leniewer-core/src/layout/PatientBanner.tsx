import React from 'react';
import { StudyBanner } from './useStudyBanner';

const Field = ({ label, value }: { label: string; value: string }) =>
  value ? (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
      <span className="text-muted-foreground text-[10px] uppercase tracking-wider">{label}</span>
      <span className="text-foreground text-[13px]">{value}</span>
    </div>
  ) : null;

/**
 * Always-visible patient and study identification. Clinical viewers keep this
 * on screen at all times so the reader never loses track of whose images are open.
 */
export function PatientBanner({ banner }: { banner: StudyBanner }) {
  if (!banner.patientName) {
    return <div className="text-muted-foreground text-[13px]">Loading study…</div>;
  }
  return (
    <div className="flex min-w-0 items-center gap-5 overflow-hidden" data-cy="leniewer-patient-banner">
      {banner.mixedPatients && (
        <span className="rounded-sm bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold uppercase text-amber-300">
          Multiple patients
        </span>
      )}
      <span className="text-foreground truncate text-[15px] font-semibold">{banner.patientName}</span>
      <Field label="MRN" value={banner.patientId} />
      <Field label="DOB" value={[banner.dob, banner.age && `(${banner.age})`].filter(Boolean).join(' ')} />
      <Field label="Sex" value={banner.sex} />
      <span className="bg-border h-5 w-px" />
      <Field label={banner.modalities || 'Study'} value={banner.studyDescription} />
      <Field label="Date" value={banner.studyDate} />
      <Field label="Acc" value={banner.accession} />
      {banner.priorsCount > 0 && (
        <span className="text-primary border-primary/40 rounded-sm border px-1.5 text-[11px]">
          {banner.priorsCount} prior{banner.priorsCount > 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
}
