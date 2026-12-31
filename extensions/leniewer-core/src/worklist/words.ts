import { day } from '../ui/dates';
import type { WorklistStudy } from './archiveSearch';
import type { DateRange } from './useStudySearch';

export const RANGES: { id: Extract<DateRange, string>; label: string }[] = [
  { id: 'all', label: 'Any date' },
  { id: 'today', label: 'Today' },
  { id: '3d', label: '3 days' },
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
];

/** A full DICOM date in words; anything else as it was sent. */
export const inWords = (date?: string): string => (/^\d{8}$/.test(date ?? '') ? day(date) : date ?? '');
export const rangeText = (r: DateRange): string =>
  typeof r === 'string' ? RANGES.find(x => x.id === r)!.label : r.from === r.to ? inWords(r.from) : `${inWords(r.from)} to ${inWords(r.to)}`;

export function ageAt(born: string, at: string): number | undefined {
  if (!/^\d{8}$/.test(born) || !/^\d{8}$/.test(at)) return undefined;
  const y = Number(at.slice(0, 4)) - Number(born.slice(0, 4)) - Number(at.slice(4) < born.slice(4));
  return y >= 0 ? y : undefined;
}
const SEX: Record<string, string> = { M: 'male', F: 'female', O: 'other' };
export const sexOf = (s: WorklistStudy): string => SEX[String(s.study.sex ?? '').trim().toUpperCase()] ?? '';
/** "58 Y, female" */
export const ageAndSex = (s: WorklistStudy): string => {
  const age = ageAt(s.patientBirthDate, s.date);
  return [age !== undefined && `${age}\u00a0Y`, sexOf(s)].filter(Boolean).join(', ');
};
export const bornText = (s: WorklistStudy): string => (s.patientBirthDate ? `Born ${inWords(s.patientBirthDate)}` : 'No birth date');
export const imagesText = (n: number): string => `${n} ${n === 1 ? 'image' : 'images'}`;
export const modalitiesOf = (s: WorklistStudy): string[] => s.modalities.split(/[\\/,]/).map(m => m.trim()).filter(Boolean);
