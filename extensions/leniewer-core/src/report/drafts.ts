/**
 * One study's draft, which more than one window may change. Each text knows the
 * window that wrote it and its number there, and a draft knows up to which
 * number it has seen each window. So two drafts can be put together in any
 * order, by any window, with the same result: a text that the other side had
 * seen and replaced goes, and texts written without knowing of each other stay
 * side by side until the reader chooses.
 */
export type Text = { findings: string; impression: string };
export type Version = Text & { window: string; n: number; at: number; /** Put aside in the last choice. */ aside?: Text };
/** The report in the archive that the draft was last saved as or read from. */
export type Saved = { /** Counts the savings and readings: archives' clocks differ. */ n: number; srUid: string; at: number; final: boolean; text: string; images?: string[] };
export type Draft = { versions: Version[]; seen: Record<string, number>; saved?: Saved };

export const NOTHING: Draft = { versions: [], seen: {} };
const MAX_WINDOWS = 60;

/** The same in every window, whatever side it comes from. */
const later = (x: Saved, y: Saved) => y.n - x.n || y.at - x.at || Number(!!y.images) - Number(!!x.images) || (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1);
const order = (a: Version, b: Version) => a.at - b.at || (a.window < b.window ? -1 : a.window > b.window ? 1 : a.n - b.n);
export const sameText = (a: Text, b: Text) => a.findings === b.findings && a.impression === b.impression;
const sameVersion = (a: Version, b: Version) => a.window === b.window && a.n === b.n;

export function merge(a: Draft, b: Draft): Draft {
  const lives = (v: Version, other: Draft) => other.versions.some(o => sameVersion(o, v)) || v.n > (other.seen[v.window] ?? 0);
  const both = [...a.versions.filter(v => lives(v, b)), ...b.versions.filter(v => lives(v, a))].sort(order);
  // The same words twice are one text: the later one stands for both.
  const versions = both.filter((v, i) => !both.slice(i + 1).some(o => sameText(o, v)));
  // A window's name begins with when it was opened: the oldest are forgotten first.
  const windows = [...new Set([...Object.keys(a.seen), ...Object.keys(b.seen)])].sort().slice(-MAX_WINDOWS);
  const seen = Object.fromEntries(windows.map(w => [w, Math.max(a.seen[w] ?? 0, b.seen[w] ?? 0)]));
  const saved = [a.saved, b.saved].filter((s): s is Saved => !!s).sort(later)[0];
  return { versions, seen, ...(saved ? { saved } : {}) };
}

/** The text a window shows: its own, or else the last one written. */
export const shownIn = (draft: Draft, window: string): Version | undefined => draft.versions.find(v => v.window === window) ?? draft.versions.at(-1);

/** A new text from a window, in place of the one it showed, or of `all`. */
export function write(draft: Draft, window: string, text: Text, at: number, { all = false, aside }: { all?: boolean; aside?: Text } = {}): Draft {
  const before = shownIn(draft, window);
  const n = (draft.seen[window] ?? 0) + 1;
  const version: Version = { findings: text.findings, impression: text.impression, window, n, at, ...(aside ? { aside } : {}) };
  return { ...draft, versions: [...(all ? [] : draft.versions.filter(v => v !== before)), version].sort(order), seen: { ...draft.seen, [window]: n } };
}

/** All texts one after the other, each field for itself; equal ones once. */
export function together(texts: Text[]): Text {
  const join = (field: keyof Text) => [...new Set(texts.map(t => t[field].trim()).filter(Boolean))].join('\n\nFrom the other window:\n');
  return { findings: join('findings'), impression: join('impression') };
}
