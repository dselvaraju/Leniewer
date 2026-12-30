/** How far a study has come. Pure, for the tests. */
export type StudyLoad = { listed: boolean; failed: boolean; series: number; settled: number; failedSeries: string[]; refused?: boolean };

/** `waiting` until every series has come or failed. */
export function studyOutcome(s: StudyLoad | undefined): 'waiting' | 'failed' | 'incomplete' | 'done' {
  if (!s) return 'waiting';
  if (s.failed) return 'failed';
  if (!s.listed || s.settled < s.series) return 'waiting';
  if (!s.failedSeries.length) return 'done';
  return s.failedSeries.length === s.series ? 'failed' : 'incomplete';
}

/** Series that failed, and series that are still on their way. At least one of either while the list itself is out. */
export function missingSeries(s: StudyLoad | undefined): { failed: number; loading: number } {
  if (!s) return { failed: 0, loading: 0 };
  if (s.failed) return { failed: Math.max(1, s.failedSeries.length), loading: 0 };
  return { failed: s.failedSeries.length, loading: s.listed ? Math.max(0, s.series - s.settled) : 1 };
}
