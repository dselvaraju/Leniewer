import { useEffect, useReducer } from 'react';
import { isRefusal } from '../nonImage/data/imageProblem';
import { markExplained } from './noticeText';

/**
 * Whether each study asked for has arrived. The engine logs a failed request
 * and waits for ever; it also keeps the failure, so asking again never reaches
 * the archive. Both are put right here.
 */
export type StudyLoad = { listed: boolean; failed: boolean; series: number; settled: number; failedSeries: string[]; refused?: boolean };

const studies = new Map<string, StudyLoad>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach(l => l());

/** `waiting` until every series has come or failed. Pure, for the tests. */
export function studyOutcome(s: StudyLoad | undefined): 'waiting' | 'failed' | 'incomplete' | 'done' {
  if (!s) return 'waiting';
  if (s.failed) return 'failed';
  if (!s.listed || s.settled < s.series) return 'waiting';
  if (!s.failedSeries.length) return 'done';
  return s.failedSeries.length === s.series ? 'failed' : 'incomplete';
}

const WRAPPED = Symbol('leniewer.studyLoad');

/** Follows the requests a data source makes for study metadata. */
export function trackStudyLoad(dataSource: any) {
  studies.clear();
  changed();
  const series = dataSource?.retrieve?.series;
  const original = series?.metadata;
  if (!original || original[WRAPPED]) return;

  const forget = (uid: string) => dataSource.deleteStudyMetadataPromise?.(`${dataSource.getConfig?.()?.name}:${uid}`);

  const wrapped = async (args: any = {}, ...rest: any[]) => {
    const uid: string = args.StudyInstanceUID;
    const load: StudyLoad = { listed: false, failed: false, series: 0, settled: 0, failedSeries: [] };
    studies.set(uid, load);
    let result: any;
    try {
      result = await original.call(series, args, ...rest);
    } catch (e) {
      load.failed = true;
      load.refused = isRefusal(e);
      markExplained(e);
      forget(uid);
      changed();
      throw e;
    }
    load.listed = true;
    // With returnPromises each series is asked for later, by its own start().
    const later = Array.isArray(result) ? result.filter(r => typeof r?.start === 'function') : [];
    load.series = later.length;
    changed();
    later.forEach(item => {
      const start = item.start;
      let started: Promise<unknown> | undefined;
      item.start = () => {
        started ??= start().then(
          (value: unknown) => {
            load.settled++;
            changed();
            return value;
          },
          (e: unknown) => {
            load.settled++;
            load.failedSeries.push(item.metadata?.SeriesInstanceUID);
            load.refused ||= isRefusal(e);
            markExplained(e);
            forget(uid);
            changed();
            throw e;
          }
        );
        return started;
      };
    });
    return result;
  };
  wrapped[WRAPPED] = true;
  series.metadata = wrapped;
}

/**
 * A study that did not come is an empty entry in the engine's list, on which it
 * stops before arranging the studies that did.
 */
export function hangLoadedStudies(hangingProtocolService: any) {
  const original = hangingProtocolService.run;
  if (!original || original[WRAPPED]) return;
  const wrapped = function (this: unknown, data: any, ...rest: unknown[]) {
    const studies = data?.studies?.filter(Boolean);
    return original.call(this, studies ? { ...data, studies, activeStudy: data.activeStudy ?? studies[0] } : data, ...rest);
  };
  wrapped[WRAPPED] = true;
  hangingProtocolService.run = wrapped;
}

/** Series of a study that did not come, so that nobody takes what is here for the whole study. */
export const seriesNotLoaded = (uid: string): number => studies.get(uid)?.failedSeries.length ?? 0;

/** Asks again for what did not come, leaving what is already open as it is. */
export async function retryStudy(dataSource: any, uid: string) {
  const missing = new Set(studies.get(uid)?.failed ? [] : studies.get(uid)?.failedSeries);
  try {
    const found = await dataSource.retrieve.series.metadata({ StudyInstanceUID: uid, returnPromises: true });
    // Unless the source hands out one request for each series, everything is here already.
    const later = Array.isArray(found) ? found.filter(s => typeof s?.start === 'function') : [];
    const load = studies.get(uid)!;
    const wanted = later.filter(s => !missing.size || missing.has(s.metadata?.SeriesInstanceUID));
    load.series = wanted.length;
    changed();
    await Promise.allSettled(wanted.map(s => s.start()));
  } catch {
    // Recorded above, and shown again.
  }
}

export function useStudyLoads(): Map<string, StudyLoad> {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    listeners.add(redraw);
    redraw();
    return () => void listeners.delete(redraw);
  }, []);
  return studies;
}
