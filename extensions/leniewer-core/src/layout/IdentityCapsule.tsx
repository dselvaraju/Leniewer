import React, { useEffect, useState } from 'react';
import { Icon } from '../ui';
import { Words } from '../ui/Words';
import { keepFromImage } from './focus';
import { StudyBanner } from './useStudyBanner';

/** Brings the part of the film strip into view that a warning is about. */
function showInStrip(selector: string) {
  const el = document.querySelector<HTMLElement>(`[data-cy=lw-series-tray] ${selector}`);
  el?.scrollIntoView({ block: 'nearest' });
  el?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
}

const DETAILS: [string, keyof StudyBanner][] = [
  ['Study', 'studyDescription'],
  ['Study date', 'studyDate'],
  ['Accession', 'accession'],
  ['Referring', 'referring'],
];

export function warningsOf(b: StudyBanner): { text: string; cy: string; at: string }[] {
  return [
    b.twoPeople && { text: 'More than one patient in this study', cy: 'lw-two-people', at: ':is([data-stranger=true], [data-cy=lw-tray-current])' },
    b.detailsDiffer && { text: 'Patient details differ between series', cy: 'lw-details-differ', at: ':is([data-stranger=true], [data-cy=lw-tray-current])' },
    b.mixedPatients && { text: 'Multiple patients', cy: 'lw-patients-multiple', at: '[data-cy=lw-tray-different]' },
    b.unconfirmedPatient && { text: 'Patient not confirmed', cy: 'lw-patient-unconfirmed', at: '[data-cy=lw-tray-unconfirmed]' },
  ].filter(Boolean) as { text: string; cy: string; at: string }[];
}

export function BackToWorklist({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="lw-back" onClick={onClick} aria-label="Back to the worklist" title="Back to the worklist" data-cy="leniewer-back-to-worklist">
      <Icon name="chevron-left" size={18} />
      <span>Worklist</span>
    </button>
  );
}

/**
 * Whose images are open: name, ID, birth date, age and sex, with every warning
 * about them. Always on screen; it wraps and never cuts. The name opens the rest.
 */
export function IdentityCapsule({ banner, opening, onWorklist, hotkeysManager }: { banner: StudyBanner; opening: boolean; onWorklist?: () => void; hotkeysManager: any }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [banner.patientName, banner.patientId]);
  const more = [...DETAILS.map(([label, key]) => [label, banner[key] as string]), ...banner.otherNames.map(n => ['Also written', n])].filter(([, v]) => v);
  return (
    <section className="lw-cap" aria-label="Patient" data-region="capsule" data-cy={banner.patientName ? 'leniewer-patient-banner' : undefined} onKeyDown={keepFromImage(hotkeysManager)} onKeyPress={keepFromImage(hotkeysManager)}>
      {onWorklist && <BackToWorklist onClick={onWorklist} />}
      {!banner.patientName ? (
        <p className="lw-cap-empty" data-cy="lw-banner-empty">
          {opening ? 'Opening study…' : banner.currentMissing ? 'Current study not loaded' : 'No study open'}
        </p>
      ) : (
        <div
          className="lw-cap-who"
          onKeyDown={e => {
            if (e.key !== 'Escape' || !open) return;
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <h1>
            <button type="button" aria-expanded={open} title={open ? 'Less' : 'More about this study'} onClick={() => setOpen(o => !o)} data-cy="lw-banner-name">
              {banner.patientName}
            </button>
          </h1>
          <div className="lw-id" data-cy="lw-banner-id">
            {banner.patientId === 'No ID' ? <b>No ID</b> : <>ID <b>{banner.patientId}</b></>}
          </div>
          <div data-cy="lw-banner-born">{banner.born === 'No birth date' ? <b>No birth date</b> : <>Born <b>{banner.born}</b></>}</div>
          {banner.ageAndSex && <div data-cy="lw-banner-age">{banner.ageAndSex}</div>}
          {open && (
            <dl data-cy="lw-banner-details">
              {more.map(([label, value]) => (
                <React.Fragment key={label + value}>
                  <dt>{label}</dt>
                  <dd><Words text={value} /></dd>
                </React.Fragment>
              ))}
            </dl>
          )}
        </div>
      )}
      {warningsOf(banner).map(w => (
        <button key={w.cy} type="button" className="lw-warn-chip" data-cy={w.cy} onClick={() => showInStrip(w.at)}>
          <Icon name="warning" size={16} />
          <span>{w.text}</span>
        </button>
      ))}
    </section>
  );
}
