import { useEffect, useState } from 'react';
import { utils } from '@ohif/core';
import { studyRelation } from '../worklist/patientMatch';

const { formatPN, formatDate } = utils;

const DERIVED_MODALITIES = new Set(['SEG', 'RTSTRUCT', 'RTPLAN', 'RTDOSE', 'SR', 'KO', 'PR', 'DOC']);

export type StudyBanner = {
  patientName: string;
  patientId: string;
  sex: string;
  dob: string;
  age: string;
  studyDescription: string;
  studyDate: string;
  accession: string;
  modalities: string;
  priorsCount: number;
  mixedPatients: boolean;
};

const empty: StudyBanner = {
  patientName: '',
  patientId: '',
  sex: '',
  dob: '',
  age: '',
  studyDescription: '',
  studyDate: '',
  accession: '',
  modalities: '',
  priorsCount: 0,
  mixedPatients: false,
};

function ageFrom(dob?: string, at?: string): string {
  if (!dob || dob.length < 8) return '';
  const ref = at && at.length >= 8 ? at : new Date().toISOString().slice(0, 10).replace(/-/g, '');
  let years = Number(ref.slice(0, 4)) - Number(dob.slice(0, 4));
  if (ref.slice(4, 8) < dob.slice(4, 8)) years -= 1;
  return years >= 0 ? `${years}Y` : '';
}

/**
 * Patient and study banner data for the primary (first-listed) study, with a
 * count of prior studies in view and a mixed-patient safety flag.
 */
export function useStudyBanner(servicesManager): StudyBanner {
  const { displaySetService } = servicesManager.services;
  const [banner, setBanner] = useState<StudyBanner>(empty);

  useEffect(() => {
    const compute = () => {
      const displaySets = displaySetService.getActiveDisplaySets();
      const instances = displaySets
        .map(ds => ds?.instances?.[0] || ds?.instance)
        .filter(Boolean);
      if (!instances.length) return;

      const primaryUID = new URLSearchParams(window.location.search)
        .get('StudyInstanceUIDs')
        ?.split(',')[0];
      const primary =
        instances.find(i => i.StudyInstanceUID === primaryUID) ?? instances[0];
      const others = [...new Map(instances.map(i => [i.StudyInstanceUID, i])).values()].map(i =>
        studyRelation(primary.StudyInstanceUID, primary, i)
      );
      const primaryModalities = [
        ...new Set(
          displaySets
            .filter(ds => (ds?.instances?.[0] || ds?.instance)?.StudyInstanceUID === primary.StudyInstanceUID)
            .map(ds => ds.Modality)
            // Derived objects (segmentations, reports, key images) are not how the study was acquired.
            .filter(m => m && !DERIVED_MODALITIES.has(m))
        ),
      ];

      setBanner({
        patientName: formatPN(primary.PatientName) || 'Unknown patient',
        patientId: primary.PatientID ?? '',
        sex: primary.PatientSex ?? '',
        dob: primary.PatientBirthDate ? formatDate(primary.PatientBirthDate) : '',
        age: primary.PatientAge || ageFrom(primary.PatientBirthDate, primary.StudyDate),
        studyDescription: primary.StudyDescription ?? '',
        studyDate: primary.StudyDate ? formatDate(primary.StudyDate) : '',
        accession: primary.AccessionNumber ?? '',
        modalities: primaryModalities.join('/'),
        priorsCount: others.filter(r => r === 'prior').length,
        mixedPatients: others.includes('different'),
      });
    };

    compute();
    const subs = [
      displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, compute),
      displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_CHANGED, compute),
    ];
    return () => subs.forEach(s => s.unsubscribe());
  }, [displaySetService]);

  return banner;
}
