import { DicomMetadataStore } from '@ohif/core';
import { nameTwoPeople, seriesRecord } from '../worklist/patientMatch';

export const TWO_PEOPLE_FUSION = 'These series name different patients, so they are not fused.';

const frameOf = (ds: any) => ds?.instances?.[0]?.FrameOfReferenceUID ?? ds?.FrameOfReferenceUID;
const personOf = (ds: any) => seriesRecord(DicomMetadataStore.getStudy(ds.StudyInstanceUID), ds.SeriesInstanceUID);

/** The PET to lay over a series: on the same frame of reference, and not of another person. */
export function fusionPartner(displaySetService: any, base: any): { pet?: any; refused?: boolean } {
  if (!base) return {};
  const pets = displaySetService
    .getActiveDisplaySets()
    .filter((ds: any) => ds.Modality === 'PT' && ds.displaySetInstanceUID !== base.displaySetInstanceUID && frameOf(ds) === frameOf(base));
  const person = personOf(base);
  const pet = pets.find((ds: any) => {
    const other = personOf(ds);
    return !person || !other || !nameTwoPeople(person, other);
  });
  return { pet, refused: !pet && pets.length > 0 };
}
