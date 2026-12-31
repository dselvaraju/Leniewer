/**
 * Pictures of studies and series, drawn by the archive (WADO-RS rendered). At most four are asked for at
 * once, only for what is on screen, and all stop when a study is opened. They live in memory only.
 */
export type Asked = { study: string; series?: string; size: number };
export type Picture =
  | { kind: 'idle' | 'loading' }
  /** The archive sends no pictures at all. */
  | { kind: 'off' }
  | { kind: 'shown'; url: string; series: string }
  /** Nothing in it is an image. `what` it has instead: its first modality. */
  | { kind: 'none'; what: string }
  | { kind: 'failed'; reason: string };

export type Access = { root?: string; headers: () => Record<string, string> };

const AT_ONCE = 4;
const KEPT = 300;
const PATIENCE = 20_000;
const TRIES = 3;
/** Kinds of object that are not images. */
const NO_IMAGE = new Set(['ECG', 'HD', 'SR', 'DOC', 'KO', 'PR', 'SEG', 'RTSTRUCT', 'RTPLAN', 'RTRECORD', 'RTDOSE', 'REG', 'FID', 'AU', 'PLAN', 'RWV', 'SMR', 'M3D', 'ANN', 'TEXTUREMAP']);
const SCOUT = /scout|locali[sz]er|topogram|survey|surview|scano/i;

export const isImage = (modality?: string) => !NO_IMAGE.has((modality ?? '').trim().toUpperCase());
/** What a study holds, when its modalities say that none of it is an image. */
export function withoutImages(modalities: string): string | undefined {
  const all = modalities.split(/[\\/,\s]+/).filter(Boolean);
  return all.length && !all.some(isImage) ? all.find(m => !['KO', 'PR'].includes(m)) ?? all[0] : undefined;
}

type Series = { uid: string; modality: string; number: number; name: string };
/** The series to try for a picture of the whole study: images by number, planning views last. */
export function forPicture(series: Series[]): Series[] {
  const scout = (s: Series) => Number(SCOUT.test(s.name));
  return series.filter(s => isImage(s.modality)).sort((a, b) => scout(a) - scout(b) || a.number - b.number);
}

export const keyOf = ({ study, series, size }: Asked) => `${study}/${series ?? ''}/${size}`;

/** By its first bytes: a static site sends no type, and a sign-in page is no picture. */
async function imageType(blob: Blob): Promise<string | undefined> {
  const [a, b] = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
  return a === 0xff && b === 0xd8 ? 'image/jpeg' : a === 0x89 && b === 0x50 ? 'image/png' : a === 0x47 && b === 0x49 ? 'image/gif' : undefined;
}

/** Said to the reader as it is. */
class Told extends Error {}
class Refused extends Told {
  constructor(readonly status: number) {
    super(status === 401 || status === 403 ? 'The archive did not accept your sign-in.' : `The archive could not draw it (${status}).`);
  }
}

type Job = Asked & { urgent: boolean; wanted: number; stop?: AbortController };
const IDLE: Picture = { kind: 'idle' };
const LOADING: Picture = { kind: 'loading' };
const OFF: Picture = { kind: 'off' };

export class StudyPictures {
  private pictures = new Map<string, Picture>();
  private jobs = new Map<string, Job>();
  private listeners = new Map<string, Set<() => void>>();
  private lists = new Map<string, Promise<Series[]>>();
  private running = 0;
  private refused = new Set<string>();
  private answered = false;
  private stopped = false;
  private disposed = false;
  /** For tests: the most that ran at once. */
  most = 0;

  constructor(private access: Access) {}

  get off() {
    return !this.access.root || (!this.answered && this.refused.size >= 3);
  }

  get(key: string): Picture {
    const picture = this.pictures.get(key) ?? IDLE;
    return this.off && picture.kind !== 'none' ? OFF : picture;
  }

  subscribe(key: string, listener: () => void) {
    const all = this.listeners.get(key) ?? new Set();
    this.listeners.set(key, all.add(listener));
    return () => {
      all.delete(listener);
      if (!all.size) this.listeners.delete(key);
    };
  }

  /** Asks for a picture for as long as somebody wants it. */
  want(asked: Asked, urgent = false): () => void {
    const key = keyOf(asked);
    const job = this.jobs.get(key) ?? { ...asked, urgent, wanted: 0 };
    job.wanted++;
    job.urgent ||= urgent;
    this.jobs.set(key, job);
    this.next();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      job.wanted--;
      // In a moment, so that a picture handed from one place to another is not asked for twice.
      window.setTimeout(() => {
        if (job.wanted || this.jobs.get(key) !== job) return;
        this.jobs.delete(key);
        job.stop?.abort();
      }, 50);
    };
  }

  retry(asked: Asked) {
    const key = keyOf(asked);
    if (this.pictures.get(key)?.kind !== 'failed') return;
    this.lists.delete(asked.study);
    this.set(key, IDLE);
    this.next();
  }

  /** Nothing more is asked for: a study is being opened, and its images come first. */
  stop() {
    this.stopped = true;
    this.jobs.forEach(j => j.stop?.abort());
  }

  dispose() {
    this.disposed = true;
    this.stop();
    this.pictures.forEach(p => p.kind === 'shown' && URL.revokeObjectURL(p.url));
    this.pictures.clear();
    this.jobs.clear();
  }

  private set(key: string, picture: Picture) {
    this.pictures.delete(key);
    if (picture !== IDLE) this.pictures.set(key, picture);
    this.listeners.get(key)?.forEach(l => l());
    if (picture.kind !== 'shown') return;
    let extra = [...this.pictures.values()].filter(p => p.kind === 'shown').length - KEPT;
    for (const [old, p] of [...this.pictures]) {
      if (extra <= 0) break;
      if (p.kind !== 'shown' || this.jobs.has(old)) continue;
      URL.revokeObjectURL(p.url);
      this.pictures.delete(old);
      extra--;
    }
  }

  private next() {
    if (this.stopped || this.off) return;
    const waiting = [...this.jobs].filter(([key, job]) => !job.stop && !this.pictures.has(key));
    waiting.sort(([, a], [, b]) => Number(b.urgent) - Number(a.urgent));
    for (const [key, job] of waiting) {
      if (this.running >= AT_ONCE) return;
      this.most = Math.max(this.most, ++this.running);
      job.stop = new AbortController();
      this.set(key, LOADING);
      this.draw(job, job.stop.signal)
        .catch((e): Picture => {
          if (job.stop!.signal.aborted) return IDLE;
          return { kind: 'failed', reason: e instanceof Told ? e.message : e?.name === 'TimeoutError' ? 'The archive took too long.' : 'The archive did not answer.' };
        })
        .then(picture => {
          this.running--;
          if (this.disposed) return void (picture.kind === 'shown' && URL.revokeObjectURL(picture.url));
          job.stop = undefined;
          const wasOff = this.off;
          this.set(key, picture);
          if (wasOff) this.listeners.forEach(all => all.forEach(l => l()));
          this.next();
        });
    }
  }

  private async draw(job: Job, signal: AbortSignal): Promise<Picture> {
    let candidates = [job.series];
    if (!job.series) {
      const all = await this.seriesOf(job.study);
      candidates = forPicture(all).slice(0, TRIES).map(s => s.uid);
      if (!candidates.length) return { kind: 'none', what: all[0]?.modality ?? '' };
    }
    let problem: unknown;
    for (const series of candidates) {
      try {
        const blob = await this.fetch(`${job.study}/series/${series}/rendered?viewport=${job.size},${job.size}`, 'image/jpeg', signal).then(r => r.blob());
        const type = await imageType(blob);
        if (!type) throw new Error('not a picture');
        this.answered = true;
        return { kind: 'shown', url: URL.createObjectURL(new Blob([blob], { type })), series: series! };
      } catch (e) {
        if (signal.aborted) throw e;
        problem = e;
      }
    }
    if (problem instanceof Refused && [404, 406, 501].includes(problem.status)) {
      this.refused.add(job.study);
      if (this.off) this.listeners.forEach(all => all.forEach(l => l()));
    }
    throw problem;
  }

  private seriesOf(study: string): Promise<Series[]> {
    let list = this.lists.get(study);
    if (!list) {
      const value = (row: any, tag: string) => row?.[tag]?.Value?.[0];
      list = this.fetch(`${study}/series?includefield=0008103E`, 'application/dicom+json')
        .then(r => r.json())
        .then((rows: any[]) => {
          // Every study has a series: an empty list is no answer.
          if (!Array.isArray(rows) || !rows.length) throw new Told('The archive sent no list of series.');
          return rows;
        })
        .then(rows => rows.map(r => ({ uid: value(r, '0020000E'), modality: value(r, '00080060') ?? '', number: Number(value(r, '00200011') ?? 1e9), name: String(value(r, '0008103E') ?? '') })));
      list.catch(() => this.lists.delete(study));
      this.lists.set(study, list);
    }
    return list;
  }

  private async fetch(path: string, accept: string, signal?: AbortSignal): Promise<Response> {
    const late = AbortSignal.timeout(PATIENCE);
    const either = new AbortController();
    const end = (s: AbortSignal) => () => either.abort(s.reason);
    late.addEventListener('abort', end(late), { once: true });
    if (signal?.aborted) either.abort(signal.reason);
    signal?.addEventListener('abort', end(signal), { once: true });
    const answer = await fetch(`${this.access.root}/studies/${path}`, { headers: { ...this.access.headers(), Accept: accept }, signal: either.signal });
    if (!answer.ok) throw new Refused(answer.status);
    return answer;
  }
}
