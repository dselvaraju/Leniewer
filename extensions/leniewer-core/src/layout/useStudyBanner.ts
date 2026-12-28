import { useEffect, useState } from 'react';
import { day } from '../ui/dates';
import { ageAndSex, ageAt, ageText } from './age';
import { detailsDiffer, displayName, otherNames, firstInstances, holdsTwoPeople, NO_NAME, peopleOf, recordsOf, fromInstance } from '../worklist/patientMatch';
import { currentStudyUid, matchOf, onGridChanged, openStudy, onStudiesChanged, openStudyUids } from '../overlays/useStudyRelation';

const DERIVED_MODALITIES = new Set(['SEG', 'RTSTRUCT', 'RTPLAN', 'RTDOSE', 'SR', 'KO', 'PR', 'DOC']);

export type StudyBanner = {
  /** Missing values are said in words: "No name", "No ID", "No birth date". */
  patientName: string;
  /** The name in the other scripts that were sent. */
  otherNames: string[];
  patientId: string;
  born: string;
  ageAndSex: string;
  referring: string;
  studyDescription: string;
  studyDate: string;
  accession: string;
  modalities: string;
  priorsCount: number;
  mixedPatients: boolean;
  unconfirmedPatient: boolean;
  /** The series of the study being read name different people. */
  twoPeople: boolean;
  /** They agree on the person, but not on every detail. */
  detailsDiffer: boolean;
  /** Other studies came, the one being read did not. */
  currentMissing: boolean;
};

const empty: StudyBanner = {
  patientName: '',
  otherNames: [],
  patientId: '',
  born: '',
  ageAndSex: '',
  referring: '',
  studyDescription: '',
  studyDate: '',
  accession: '',
  modalities: '',
  priorsCount: 0,
  mixedPatients: false,
  unconfirmedPatient: false,
  twoPeople: false,
  detailsDiffer: false,
  currentMissing: false,
};

/**
 * Patient and study banner data for the primary (first-listed) study, with a
 * count of prior studies in view and flags for other or unconfirmed patients.
 * When that study names two people, the one in the active pane is named.
 */
export function useStudyBanner(servicesManager): StudyBanner {
  const { displaySetService, viewportGridService } = servicesManager.services;
  const [banner, setBanner] = useState<StudyBanner>(empty);

  useEffect(() => {
    const compute = () => {
      const displaySets = displaySetService.getActiveDisplaySets();
      const instances = displaySets
        .map(ds => ds?.instances?.[0] || ds?.instance)
        .filter(Boolean);
      // Between two studies nothing of the last one stays.
      if (!instances.length) return setBanner(empty);

      const primaryUID = currentStudyUid() ?? instances[0].StudyInstanceUID;
      const study = openStudy(displaySetService, primaryUID);
      const sent = firstInstances(study);
      const records = recordsOf(study);
      const twoPeople = holdsTwoPeople(records);
      const activeUid = viewportGridService.getDisplaySetsUIDsForViewport(viewportGridService.getActiveViewportId())?.[0];
      const active = activeUid && displaySetService.getDisplaySetByUID(activeUid);
      const inPane = twoPeople && active?.StudyInstanceUID === primaryUID ? active.instances?.[0] ?? active.instance : undefined;
      const primary = inPane ?? sent[0];
      // No other study takes its place here.
      if (!primary) return setBanner({ ...empty, currentMissing: true });
      const patient = inPane ? fromInstance(inPane) : peopleOf(study)[0];
      /** From the first series that has it. */
      const say = (tag: string) => [primary, ...sent].find(i => i[tag])?.[tag] ?? '';
      const date = say('StudyDate');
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

      const next: StudyBanner = {
        patientName: displayName(patient.name) || NO_NAME,
        otherNames: otherNames(patient.name),
        patientId: String(patient.mrn ?? '') || 'No ID',
        born: day(patient.birthDate) || 'No birth date',
        ageAndSex: ageAndSex(ageText(primary.PatientAge) || ageAt(patient.birthDate, date), patient.sex ?? '', !!patient.birthDate),
        referring: displayName(say('ReferringPhysicianName')),
        studyDescription: say('StudyDescription'),
        studyDate: day(date),
        accession: say('AccessionNumber'),
        modalities: primaryModalities.join('/'),
        priorsCount: others.filter(r => r === 'prior').length,
        mixedPatients: others.includes('different'),
        unconfirmedPatient: others.includes('unconfirmed'),
        twoPeople,
        detailsDiffer: detailsDiffer(records),
        currentMissing: false,
      };
      setBanner(old => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };

    compute();
    const stopGrid = onGridChanged(viewportGridService, compute);
    const stopStudies = onStudiesChanged(displaySetService, compute);
    return () => {
      stopStudies();
      stopGrid();
    };
  }, [displaySetService, viewportGridService]);

  return banner;
}
