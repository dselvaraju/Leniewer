const SEX: Record<string, string> = { F: 'female', M: 'male', O: 'other' };

/** Patient's Age (0010,1010) as sent, "043Y" as "43 Y"; months, weeks and days keep their unit. */
export function ageText(sent?: string): string {
  const m = /^\s*(\d{1,3})\s*([DWMY])\s*$/i.exec(sent ?? '');
  return m ? `${Number(m[1])} ${m[2].toUpperCase()}` : '';
}

/** Whole years between a birth date and the study date. */
export function ageAt(birthDate?: string, studyDate?: string): string {
  if (!/^\d{8}/.test(birthDate ?? '') || !/^\d{8}/.test(studyDate ?? '')) return '';
  let years = Number(studyDate!.slice(0, 4)) - Number(birthDate!.slice(0, 4));
  if (studyDate!.slice(4, 8) < birthDate!.slice(4, 8)) years -= 1;
  return years >= 0 ? `${years} Y` : '';
}

/** "58 Y, female". Without a birth date the number is named: "Age 43 Y". */
export const ageAndSex = (age: string, sex: string, hasBirthDate: boolean): string =>
  [age && (hasBirthDate ? age : `Age ${age}`), SEX[sex.trim().toUpperCase()] ?? sex].filter(Boolean).join(', ');
