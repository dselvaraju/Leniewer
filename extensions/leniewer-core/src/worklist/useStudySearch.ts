import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchiveCheck } from './patientMatch';
import { searchSameId, searchStudies, WorklistStudy } from './archiveSearch';

export type { WorklistStudy } from './archiveSearch';

export type WorklistSeries = {
  seriesInstanceUid: string;
  modality: string;
  seriesNumber: string;
  numSeriesInstances: number;
  description: string;
};

export type DateRange = 'today' | '3d' | '7d' | '30d' | 'all';

export type WorklistFilters = {
  text: string;
  modalities: string[];
  range: DateRange;
};

const ymd = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

function rangeToDates(range: DateRange): { startDate?: string; endDate?: string } {
  if (range === 'all') return {};
  const days = { today: 0, '3d': 2, '7d': 6, '30d': 29 }[range];
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return { startDate: ymd(start), endDate: ymd(end) };
}

/**
 * One search box covers name, MRN and accession: digits-heavy input is tried
 * as MRN and accession, anything else as a patient name. Results are merged
 * and de-duplicated by StudyInstanceUID.
 */
export function useStudySearch(dataSource, filters: WorklistFilters) {
  const [studies, setStudies] = useState<WorklistStudy[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const run = useCallback(async () => {
    if (!dataSource) return;
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    const base = {
      ...rangeToDates(filters.range),
      modalitiesInStudy: filters.modalities.length ? filters.modalities.join('\\') : undefined,
      limit: 200,
    };
    const text = filters.text.trim();
    // Names match anywhere and case-insensitively (*text*), as readers type a
    // fragment of a surname; MRN and accession stay exact.
    const byName = { ...base, patientName: text, disableWildcard: false };
    const queries = !text
      ? [base]
      : /\d/.test(text)
        ? [
            { ...base, patientId: text },
            { ...base, accessionNumber: text },
            byName,
          ]
        : [byName];
    try {
      const results = await Promise.all(queries.map(q => searchStudies(dataSource, q)));
      if (id !== requestId.current) return;
      const byUid = new Map<string, WorklistStudy>();
      results.flat().forEach((s: WorklistStudy) => byUid.set(s.studyInstanceUid, s));
      const sorted = [...byUid.values()].sort((a, b) =>
        `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)
      );
      setStudies(sorted);
    } catch (e) {
      if (id !== requestId.current) return;
      // What was found before is no answer to this search.
      setStudies([]);
      setError((e as Error)?.message ?? 'Search failed');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [dataSource, filters.text, filters.modalities, filters.range]);

  useEffect(() => {
    const t = window.setTimeout(run, 250);
    return () => window.clearTimeout(t);
  }, [run]);

  return { studies, loading, error, refresh: run };
}

/** Series of the selected study, and the other studies filed under the same ID. */
export function useStudyDetails(dataSource, study: WorklistStudy | null) {
  const [series, setSeries] = useState<WorklistSeries[]>([]);
  const [seriesCheck, setSeriesCheck] = useState<ArchiveCheck>('searching');
  const [others, setOthers] = useState<WorklistStudy[]>([]);
  const [check, setCheck] = useState<ArchiveCheck>('searching');

  useEffect(() => {
    let cancelled = false;
    setSeries([]);
    setSeriesCheck('searching');
    setOthers([]);
    setCheck('searching');
    if (!dataSource || !study) return;
    dataSource.query.series
      .search(study.studyInstanceUid)
      .then(
        // Every study has a series: an empty list means that the answer could not be read.
        (s: WorklistSeries[] | undefined) => {
          if (cancelled) return;
          setSeries(s ?? []);
          setSeriesCheck(s?.length ? 'done' : 'failed');
        },
        () => !cancelled && setSeriesCheck('failed')
      );
    searchSameId(dataSource, study.studyInstanceUid, study.mrn).then(
      found => {
        if (cancelled) return;
        setOthers(found);
        setCheck('done');
      },
      () => !cancelled && setCheck('failed')
    );
    return () => {
      cancelled = true;
    };
  }, [dataSource, study]);

  return { series, seriesCheck, others, check };
}
