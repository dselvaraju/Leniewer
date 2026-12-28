import { DicomMetadataStore } from '@ohif/core';
import { nameTwoPeople, seriesRecord } from '../worklist/patientMatch';

export const TWO_PEOPLE_FUSION = 'These series name different patients, so they are not fused.';

export const UNEVEN_FUSION = 'PET slices are missing, uneven or tilted, so uptake would be drawn in the wrong place. Read the PET beside the CT.';

const frameOf = (ds: any) => ds?.instances?.[0]?.FrameOfReferenceUID ?? ds?.FrameOfReferenceUID;
const personOf = (ds: any) => seriesRecord(DicomMetadataStore.getStudy(ds.StudyInstanceUID), ds.SeriesInstanceUID);

/** The PET to lay over a series: on the same frame of reference, and not of another person. */
export function fusionPartner(displaySetService: any, base: any): { pet?: any; refused?: string } {
  if (!base) return {};
  const pets = displaySetService
    .getActiveDisplaySets()
    .filter((ds: any) => ds.Modality === 'PT' && ds.displaySetInstanceUID !== base.displaySetInstanceUID && frameOf(ds) === frameOf(base));
  const person = personOf(base);
  const same = pets.filter((ds: any) => {
    const other = personOf(ds);
    return !person || !other || !nameTwoPeople(person, other);
  });
  const pet = same.find((ds: any) => ds.isReconstructable && !ds.unevenSlices);
  if (pet || !pets.length) return { pet };
  return { refused: same.length ? UNEVEN_FUSION : TWO_PEOPLE_FUSION };
}
