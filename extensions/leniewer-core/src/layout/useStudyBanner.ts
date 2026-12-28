import { useEffect, useState } from 'react';
import { utils } from '@ohif/core';
import { displayName, NO_NAME } from '../worklist/patientMatch';
import { currentStudyUid, matchOf, onStudiesChanged, openStudyUids } from '../overlays/useStudyRelation';

const { formatDate } = utils;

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
  unconfirmedPatient: boolean;
  /** Other studies came, the one being read did not. */
  currentMissing: boolean;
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
  unconfirmedPatient: false,
  currentMissing: false,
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
 * count of prior studies in view and flags for other or unconfirmed patients.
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

      const primaryUID = currentStudyUid();
      const primary = primaryUID ? instances.find(i => i.StudyInstanceUID === primaryUID) : instances[0];
      // No other study takes its place here.
      if (!primary) return setBanner({ ...empty, currentMissing: true });
      const others = openStudyUids(displaySetService).map(uid => matchOf(displaySetService, uid).relation);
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
        patientName: displayName(primary.PatientName) || NO_NAME,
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
        unconfirmedPatient: others.includes('unconfirmed'),
        currentMissing: false,
      });
    };

    compute();
    return onStudiesChanged(displaySetService, compute);
  }, [displaySetService]);

  return banner;
}
