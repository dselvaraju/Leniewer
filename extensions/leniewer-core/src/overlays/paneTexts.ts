import { clock, day } from '../ui/dates';
import { displayName, NO_NAME } from '../worklist/patientMatch';
import { viewName } from './viewName';

const num = (v: any) => (v === undefined || v === null || v === '' ? undefined : Number(v));

/** What the header of an image says, by the name of its place in the corner text: what it is, and the words. */
export function headerTexts(r: any): Record<string, [string, string | undefined]> {
  const kvp = num(r.KVP);
  const mas = num(r.Exposure) ?? num(r.XRayTubeCurrent);
  const st = num(r.SliceThickness);
  return {
    name: ['Patient name', displayName(r.PatientName) || NO_NAME],
    id: ['Patient ID', r.PatientID ? `ID ${r.PatientID}` : 'No ID'],
    date: ['Study date and time', [day(r.StudyDate), clock(r.StudyTime)].filter(Boolean).join(' ')],
    born: ['Birth date and sex', [r.PatientBirthDate ? `Born ${day(r.PatientBirthDate)}` : 'No birth date', r.PatientSex].filter(Boolean).join(', ')],
    place: ['Institution', r.InstitutionName],
    view: ['View', viewName(r)],
    series: ['Series', [r.Modality, r.SeriesNumber !== undefined && r.SeriesNumber !== null ? `Se ${r.SeriesNumber}` : ''].filter(Boolean).join(' ')],
    desc: ['Series description', r.SeriesDescription],
    thick: ['Slice thickness', st ? `ST ${st.toFixed(st < 1 ? 2 : 1)} mm` : ''],
    tech: ['Acquisition technique', [kvp ? `${kvp} kV` : '', mas ? `${mas} mAs` : ''].filter(Boolean).join(' ')],
  };
}
