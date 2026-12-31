/**
 * Pictures that are asked for a few at a time, and only for as long as somebody
 * wants them. They live in memory only.
 */
export type Waiting = { kind: 'idle' | 'loading' };
export type Shown = { kind: 'shown'; url: string };
export type Failed = { kind: 'failed'; reason: string };

type Job<Asked> = { asked: Asked; urgent: boolean; wanted: number; stop?: AbortController };
const IDLE: Waiting = { kind: 'idle' };
const LOADING: Waiting = { kind: 'loading' };

/** `Done` is what may come of a picture besides a failure. */
export abstract class PictureQueue<Asked, Done extends { kind: string } = Shown> {
  private pictures = new Map<string, Waiting | Failed | Done>();
  private jobs = new Map<string, Job<Asked>>();
  private listeners = new Map<string, Set<() => void>>();
  private running = 0;
  private stopped = false;
  private disposed = false;
  /** For tests: the most that ran at once. */
  most = 0;

  constructor(private atOnce: number, private kept: number) {}

  abstract keyOf(asked: Asked): string;
  protected abstract draw(asked: Asked, signal: AbortSignal): Promise<Done>;
  protected abstract reasonOf(error: any): string;
  /** Nothing is asked for while this is so. */
  protected get blocked() {
    return false;
  }

  get(key: string): Waiting | Failed | Done {
    return this.pictures.get(key) ?? IDLE;
  }

  subscribe(key: string, listener: () => void) {
    const all = this.listeners.get(key) ?? new Set();
    this.listeners.set(key, all.add(listener));
    return () => {
      all.delete(listener);
      if (!all.size) this.listeners.delete(key);
    };
  }

  protected tellAll() {
    this.listeners.forEach(all => all.forEach(l => l()));
  }

  /** Asks for a picture for as long as somebody wants it. */
  want(asked: Asked, urgent = false): () => void {
    const key = this.keyOf(asked);
    const job = this.jobs.get(key) ?? { asked, urgent, wanted: 0 };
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
      setTimeout(() => {
        if (job.wanted || this.jobs.get(key) !== job) return;
        this.jobs.delete(key);
        job.stop?.abort();
      }, 50);
    };
  }

  retry(asked: Asked) {
    const key = this.keyOf(asked);
    if (this.pictures.get(key)?.kind !== 'failed') return;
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
    this.pictures.forEach(drop);
    this.pictures.clear();
    this.jobs.clear();
  }

  private set(key: string, picture: Waiting | Failed | Done) {
    this.pictures.delete(key);
    if (picture !== IDLE) this.pictures.set(key, picture);
    this.listeners.get(key)?.forEach(l => l());
    if (picture.kind !== 'shown') return;
    let extra = [...this.pictures.values()].filter(p => p.kind === 'shown').length - this.kept;
    for (const [old, p] of [...this.pictures]) {
      if (extra <= 0) break;
      if (p.kind !== 'shown' || this.jobs.has(old)) continue;
      drop(p);
      this.pictures.delete(old);
      extra--;
    }
  }

  private next() {
    if (this.stopped || this.blocked) return;
    const waiting = [...this.jobs].filter(([key, job]) => !job.stop && !this.pictures.has(key));
    waiting.sort(([, a], [, b]) => Number(b.urgent) - Number(a.urgent));
    for (const [key, job] of waiting) {
      if (this.running >= this.atOnce) return;
      this.most = Math.max(this.most, ++this.running);
      job.stop = new AbortController();
      const { signal } = job.stop;
      this.set(key, LOADING);
      this.draw(job.asked, signal)
        .catch((e): Waiting | Failed => (signal.aborted ? IDLE : { kind: 'failed', reason: this.reasonOf(e) }))
        .then(picture => {
          this.running--;
          if (this.disposed) return drop(picture);
          job.stop = undefined;
          this.set(key, picture);
          this.next();
        });
    }
  }
}

function drop(picture: { kind: string }) {
  if (picture.kind === 'shown') URL.revokeObjectURL((picture as Shown).url);
}
