/**
 * 'CT\\PT' (DICOM multi-value) as a list short enough for one table cell: at
 * most three, and fewer when their names are long. At least one is always shown.
 */
export function shortModalities(value?: string): { shown: string[]; more: number; all: string[] } {
  const all = (value ?? '').split(/[\\,]/).map(m => m.trim()).filter(Boolean);
  const shown: string[] = [];
  for (const m of all) {
    if (shown.length === 3 || (shown.length && [...shown, m].join(' ').length > 16)) break;
    shown.push(m);
  }
  return { shown, more: all.length - shown.length, all };
}
