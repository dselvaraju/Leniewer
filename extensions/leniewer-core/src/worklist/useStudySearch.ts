import { useCallback, useEffect, useRef, useState } from 'react';

export type WorklistStudy = {
  studyInstanceUid: string;
  date: string;
  time: string;
  accession: string;
  mrn: string;
  patientName: string;
  patientBirthDate: string;
  instances: number;
  description: string;
  modalities: string;
  referringPhysicianName: string;
};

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
      const results = await Promise.all(queries.map(q => dataSource.query.studies.search(q)));
      if (id !== requestId.current) return;
      const byUid = new Map<string, WorklistStudy>();
      results.flat().forEach((s: WorklistStudy) => byUid.set(s.studyInstanceUid, withoutKeyObjects(s)));
      const sorted = [...byUid.values()].sort((a, b) =>
        `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)
      );
      setStudies(sorted);
    } catch (e) {
      if (id === requestId.current) setError((e as Error)?.message ?? 'Search failed');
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

/** Series of the selected study, and other studies for the same patient (priors). */
export function useStudyDetails(dataSource, study: WorklistStudy | null) {
  const [series, setSeries] = useState<WorklistSeries[]>([]);
  const [priors, setPriors] = useState<WorklistStudy[]>([]);

  useEffect(() => {
    let cancelled = false;
    setSeries([]);
    setPriors([]);
    if (!dataSource || !study) return;
    dataSource.query.series
      .search(study.studyInstanceUid)
      .then(s => !cancelled && setSeries(s))
      .catch(() => undefined);
    if (study.mrn) {
      dataSource.query.studies
        .search({ patientId: study.mrn, disableWildcard: true, limit: 50 })
        .then((all: WorklistStudy[]) => {
          if (cancelled) return;
          setPriors(
            all
              .filter(s => s.studyInstanceUid !== study.studyInstanceUid && s.mrn === study.mrn)
              .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))
          );
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [dataSource, study]);

  return { series, priors };
}

/** Key-image notes (KO) are not something the reader scans for; keep the modality column to images. */
function withoutKeyObjects(s: WorklistStudy): WorklistStudy {
  const modalities = (s.modalities ?? '')
    .split(/[\\/,]/)
    .filter(m => m && m !== 'KO')
    .join('\\');
  return { ...s, modalities: modalities || s.modalities };
}
