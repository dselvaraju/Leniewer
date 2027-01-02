/**
 * What this workstation keeps for each study, under a name of its own: windows
 * with different studies open never write over each other's.
 */
export function studyStorage<T>(prefix: string, limit: number, age: (value: T) => number) {
  const nameOf = (studyUid: string) => `${prefix}.${studyUid}`;
  const uidOf = (key: string | null) => (key?.startsWith(`${prefix}.`) ? key.slice(prefix.length + 1) : undefined);
  const parse = (raw: string | null): T | undefined => {
    try {
      return raw ? JSON.parse(raw) : undefined;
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
    const all = studies();
    if (all.length <= limit) return;
    all
      .filter(uid => uid !== keep)
      .map(uid => ({ uid, at: age(read(uid) as T) || 0 }))
      .sort((a, b) => a.at - b.at)
      .slice(0, all.length - limit)
      .forEach(({ uid }) => localStorage.removeItem(nameOf(uid)));
  };
  return {
    read,
    studies,
    /** False where the browser did not keep it. */
    write(studyUid: string, value: T): boolean {
      try {
        const isNew = localStorage.getItem(nameOf(studyUid)) === null;
        localStorage.setItem(nameOf(studyUid), JSON.stringify(value));
        if (isNew) prune(studyUid);
        return true;
      } catch {
        return false;
      }
    },
    /** Another window of this browser wrote. */
    follow(heard: (studyUid: string, value: T) => void) {
      window.addEventListener('storage', e => {
        const studyUid = uidOf(e.key);
        const value = parse(e.newValue);
        if (studyUid && value) heard(studyUid, value);
      });
    },
    /** What an earlier Leniewer kept for all studies under one name, taken over and removed. */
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
