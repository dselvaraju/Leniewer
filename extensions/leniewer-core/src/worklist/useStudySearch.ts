import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveCheck } from './patientMatch';
import { findStudies, Found, searchSameId, WorklistStudy } from './archiveSearch';

export type { WorklistStudy } from './archiveSearch';

export type WorklistSeries = {
  seriesInstanceUid: string;
  modality: string;
  seriesNumber: string;
  numSeriesInstances: number;
  description: string;
};

/** A preset, or days chosen by the reader (YYYYMMDD). */
export type DateRange = 'today' | '3d' | '7d' | '30d' | 'all' | { from: string; to: string };

export type WorklistFilters = {
  text: string;
  modalities: string[];
  range: DateRange;
};

const ymd = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

function rangeToDates(range: DateRange): { startDate?: string; endDate?: string } {
  if (range === 'all') return {};
  if (typeof range === 'object') return { startDate: range.from, endDate: range.to };
  const days = { today: 0, '3d': 2, '7d': 6, '30d': 29 }[range];
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return { startDate: ymd(start), endDate: ymd(end) };
}

type Answer = Found & { /** The filters it answers. */ key: string; error: string | null };
const NONE: Answer = { studies: [], limited: false, failed: [], key: '', error: null };

/**
 * One search box covers ID, accession, name and description. `waiting` is true from
 * the moment a filter changes until its own answer is here: what is listed until
 * then belongs to the filters before, and must not be opened by Enter.
 */
export function useStudySearch(dataSource, filters: WorklistFilters) {
  const [answer, setAnswer] = useState<Answer>(NONE);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);
  const asked = useRef('');
  const key = JSON.stringify(filters);

  const run = useCallback(async () => {
    if (!dataSource) return;
    const id = ++requestId.current;
    asked.current = key;
    setLoading(true);
    let next: Answer;
    try {
      next = { ...(await findStudies(dataSource, filters.text, filters.modalities, rangeToDates(filters.range))), key, error: null };
    } catch (e) {
      // What was found before is no answer to this search.
      next = { ...NONE, key, error: (e as Error)?.message ?? 'Search failed' };
    }
    if (id !== requestId.current) return;
    setAnswer(next);
    setLoading(false);
  }, [dataSource, key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // An answer still on its way is to the filters before.
    requestId.current++;
    asked.current = '';
    const t = window.setTimeout(() => asked.current !== key && run(), 250);
    return () => window.clearTimeout(t);
  }, [run]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Asks at once, for a reader who does not wait. */
  const hurry = () => void (asked.current !== key && run());
  return { ...answer, loading, waiting: answer.key !== key, refresh: run, hurry };
}

type Details = { study: WorklistStudy | null; series: WorklistSeries[]; seriesCheck: ArchiveCheck; others: WorklistStudy[]; check: ArchiveCheck };
const nothingYet = (study: WorklistStudy | null): Details => ({ study, series: [], seriesCheck: 'searching', others: [], check: 'searching' });

/** Series of the selected study, and the other studies filed under the same ID. Never those of the study before; asked again with every new list. */
export function useStudyDetails(dataSource, study: WorklistStudy | null) {
  const [tries, setTries] = useState(0);
  const [details, setDetails] = useState<Details>(nothingYet(null));

  useEffect(() => {
    setDetails(nothingYet(study));
    if (!dataSource || !study) return;
    let current = true;
    const uid = study.studyInstanceUid;
    const add = (part: Partial<Details>) => current && setDetails(d => ({ ...d, ...part }));
    // Open files answer at once, without a promise.
    const ask = () => {
    Promise.resolve(dataSource.query.series.search(uid)).then(
      // Every study has a series: an empty list means that the answer could not be read.
      (s: WorklistSeries[] | undefined) => add({ series: s ?? [], seriesCheck: s?.length ? 'done' : 'failed' }),
      () => add({ seriesCheck: 'failed' })
    );
    searchSameId(dataSource, uid, study.mrn).then(
      others => add({ others, check: 'done' }),
      () => add({ check: 'failed' })
    );
    };
    // Not for every study that the arrow keys pass by.
    const timer = window.setTimeout(ask, 120);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [dataSource, study, tries]);

  const again = useCallback(() => setTries(n => n + 1), []);
  return useMemo(() => ({ ...(details.study === study ? details : nothingYet(study)), again }), [details, study, again]);
}
