import { useEffect, useReducer } from 'react';
import { isRefusal } from '../nonImage/data/imageProblem';
import { markExplained } from './noticeText';
import { missingSeries, StudyLoad, studyOutcome } from './studyOutcome';

export { studyOutcome } from './studyOutcome';

/**
 * Whether each study asked for has arrived. The engine logs a failed request
 * and waits for ever; it also keeps the failure, so asking again never reaches
 * the archive. Both are put right here.
 */
const studies = new Map<string, StudyLoad>();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach(l => l());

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

/** How far a study has come, however it was asked for: by the address, the series list, a comparison or a retry. Undefined where it never was. */
export const outcomeOf = (uid: string) => (studies.has(uid) ? studyOutcome(studies.get(uid)) : undefined);

export function onStudyLoads(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The answer on its way, whoever asked. Resolves when every series has come or failed. */
export const settledStudy = (uid: string) =>
  new Promise<void>(done => {
    const look = () => {
      if (outcomeOf(uid) === 'waiting') return;
      stop();
      done();
    };
    const stop = onStudyLoads(look);
    look();
  });

/** The archive answered, but nothing of it can be shown. */
export function nothingCame(uid: string) {
  const load = studies.get(uid);
  if (load) load.failed = true;
  changed();
}

/** Series of a study that are not here, so that nobody takes what is here for the whole study. */
export const seriesNotLoaded = (uid: string) => missingSeries(studies.get(uid));

/** Asks again for what did not come, leaving what is already open as it is. */
export async function retryStudy(dataSource: any, uid: string) {
  const before = studies.get(uid);
  const missing = new Set(before?.failed ? [] : before?.failedSeries);
  try {
    const found = await dataSource.retrieve.series.metadata({ StudyInstanceUID: uid, returnPromises: true });
    // Unless the source hands out one request for each series, everything is here already.
    const later = Array.isArray(found) ? found.filter(s => typeof s?.start === 'function') : [];
    const load = studies.get(uid)!;
    const wanted = later.filter(s => !missing.size || missing.has(s.metadata?.SeriesInstanceUID));
    // The others are here since the first time.
    load.settled += later.length - wanted.length;
    changed();
    await Promise.allSettled(wanted.map(s => s.start()));
  } catch {
    // Recorded above, and shown again. What came the first time is still here.
    if (before && studyOutcome(before) === 'incomplete') {
      studies.set(uid, before);
      changed();
    }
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
