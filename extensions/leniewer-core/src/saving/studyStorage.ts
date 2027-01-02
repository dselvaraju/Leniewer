/**
 * What this workstation keeps for each study, under a name of its own: windows
 * with different studies open never write over each other's.
 * `sound` leaves out what is damaged: no record may keep a study from opening.
 */
export function studyStorage<T>(prefix: string, limit: number, age: (value: T) => number, sound: (value: unknown) => T | undefined) {
  const nameOf = (studyUid: string) => `${prefix}.${studyUid}`;
  const uidOf = (key: string | null) => (key?.startsWith(`${prefix}.`) ? key.slice(prefix.length + 1) : undefined);
  const parse = (raw: string | null): T | undefined => {
    try {
      return raw ? sound(JSON.parse(raw)) : undefined;
    } catch {
      return undefined;
    }
  };
  const read = (studyUid: string): T | undefined => {
    try {
      return parse(localStorage.getItem(nameOf(studyUid)));
    } catch {
      return undefined;
    }
  };
  const studies = (): string[] => {
    try {
      return Object.keys(localStorage).map(uidOf).filter((uid): uid is string => !!uid);
    } catch {
      return [];
    }
  };
  /** Storage never grows without bound: the longest untouched go. */
  const prune = (keep: string) => {
    const ageOf = (value?: T) => (value ? age(value) || 0 : 0);
    const all = studies();
    if (all.length <= limit) return;
    all
      .filter(uid => uid !== keep)
      .map(uid => ({ uid, at: ageOf(read(uid)) }))
      .sort((a, b) => a.at - b.at)
      .slice(0, all.length - limit)
      .forEach(({ uid }) => localStorage.removeItem(nameOf(uid)));
  };
  return {
    read,
    studies,
    /** False where the browser did not keep it. */
    write(studyUid: string, value: T): boolean {
      let isNew = false;
      try {
        isNew = localStorage.getItem(nameOf(studyUid)) === null;
        localStorage.setItem(nameOf(studyUid), JSON.stringify(value));
      } catch {
        return false;
      }
      if (isNew) prune(studyUid);
      return true;
    },
    /** Another window of this browser wrote. `back`: this one may have missed it, as a computer that slept. */
    follow(heard: (studyUid: string, value: T) => void, back: () => void) {
      window.addEventListener('focus', back);
      window.addEventListener('pageshow', back);
      document.addEventListener('visibilitychange', () => !document.hidden && back());
      window.addEventListener('storage', e => {
        const studyUid = uidOf(e.key);
        const value = parse(e.newValue);
        if (studyUid && value) heard(studyUid, value);
      });
    },
    /** What an earlier Leniewer kept for all studies under one name. It is removed once `take` says that all of it is kept. */
    takeOver<Old>(oldKey: string, take: (old: Old) => boolean) {
      try {
        const raw = localStorage.getItem(oldKey);
        if (raw && take(JSON.parse(raw))) localStorage.removeItem(oldKey);
      } catch {
        // Not ours to read, or no room: it stays where it is.
      }
    },
  };
}
