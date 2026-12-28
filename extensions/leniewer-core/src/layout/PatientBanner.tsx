import React from 'react';
import { StudyBanner } from './useStudyBanner';

/** `gives`: shortened first when the header is full, so that the patient's name never is. */
const Field = ({ label, value, gives }: { label: string; value: string; gives?: boolean }) =>
  value ? (
    <div className={`flex items-baseline gap-1.5 whitespace-nowrap ${gives ? 'min-w-0' : 'shrink-0'}`}>
      <span className="text-muted-foreground text-[12px]">{label}</span>
      <span className="text-foreground truncate text-[13px] font-medium">{value}</span>
    </div>
  ) : null;

/**
 * Always-visible patient and study identification. Clinical viewers keep this
 * on screen at all times so the reader never loses track of whose images are open.
 */
export function PatientBanner({ banner, opening }: { banner: StudyBanner; opening: boolean }) {
  if (!banner.patientName) {
    return <div className="text-muted-foreground text-[13px]" data-cy="lw-banner-empty">{opening ? 'Opening study…' : banner.currentMissing ? 'Current study not loaded' : 'No study open'}</div>;
  }
  return (
    <div className="flex min-w-0 items-center gap-5 overflow-hidden" data-cy="leniewer-patient-banner">
      {banner.mixedPatients && (
        <span className="lw-chip lw-chip--warning shrink-0 font-semibold">Multiple patients</span>
      )}
      {banner.unconfirmedPatient && (
        <span className="lw-chip lw-chip--warning shrink-0 font-semibold" data-cy="lw-patient-unconfirmed">Patient not confirmed</span>
      )}
      <span className="text-foreground max-w-[320px] shrink-0 truncate text-[17px] font-semibold">{banner.patientName}</span>
      <Field label="MRN" value={banner.patientId} />
      <Field label="DOB" value={[banner.dob, banner.age && `(${banner.age})`].filter(Boolean).join(' ')} />
      <Field label="Sex" value={banner.sex} />
      <span className="bg-border h-5 w-px shrink-0" />
      <Field label={banner.modalities || 'Study'} value={banner.studyDescription} gives />
      <Field label="Date" value={banner.studyDate} />
      <Field label="Acc" value={banner.accession} gives />
      {banner.priorsCount > 0 && (
        <span className="lw-chip lw-chip--prior shrink-0" data-cy="leniewer-prior-chip">
          {banner.priorsCount} prior{banner.priorsCount > 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
}
