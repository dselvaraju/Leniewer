/**
 * One study's draft, which more than one window may change. Each text knows the
 * window that wrote it and its number there, and a draft knows up to which
 * number it has seen each window. So two drafts can be put together in any
 * order, by any window, with the same result: a text that the other side had
 * seen and replaced goes, and texts written without knowing of each other stay
 * side by side until the reader chooses.
 */
export type Text = { findings: string; impression: string };
export type Version = Text & { window: string; n: number; at: number; /** Texts put aside, in an order of their own. */ aside?: Text[] };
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

const plain = ({ findings, impression }: Text): Text => ({ findings, impression });

/** A text with others put aside, each once: not itself, and none that is empty. */
function withAside({ aside: _, ...v }: Version, texts: Text[]): Version {
  const aside = texts
    .map(plain)
    .filter((t, i, all) => (t.findings.trim() || t.impression.trim()) && !sameText(t, v) && all.findIndex(o => sameText(o, t)) === i)
    .sort((x, y) => (JSON.stringify(x) < JSON.stringify(y) ? -1 : 1));
  return aside.length ? { ...v, aside } : v;
}

/** The same words, with at least the same put aside. */
const covers = (o: Version, v: Version) => sameText(o, v) && (v.aside ?? []).every(t => o.aside?.some(a => sameText(a, t)));

export function merge(a: Draft, b: Draft): Draft {
  const lives = (v: Version, other: Draft) => other.versions.some(o => sameVersion(o, v)) || v.n > (other.seen[v.window] ?? 0);
  const both = [...a.versions.filter(v => lives(v, b)), ...b.versions.filter(v => lives(v, a))].sort(order);
  // The same words twice are one text, and one of them goes if the other has all that was put aside with it. Else both stay:
  // a version is never changed, or a window that knows it as it was could replace it without what it was given since.
  const versions = both.filter((v, i) => !both.some((o, k) => k !== i && covers(o, v) && (k > i || !covers(v, o))));
  // A window's name begins with when it was opened: the oldest are forgotten first.
  const windows = [...new Set([...Object.keys(a.seen), ...Object.keys(b.seen)])].sort().slice(-MAX_WINDOWS);
  const seen = Object.fromEntries(windows.map(w => [w, Math.max(a.seen[w] ?? 0, b.seen[w] ?? 0)]));
  const saved = [a.saved, b.saved].filter((s): s is Saved => !!s).sort(later)[0];
  return { versions, seen, ...(saved ? { saved } : {}) };
}

/** The different texts of a draft, oldest first, each with all that was put aside with these words. */
export const textsIn = ({ versions }: Draft): Version[] =>
  versions
    .filter((v, i) => !versions.slice(i + 1).some(o => sameText(o, v)))
    .map(v => withAside(v, versions.filter(o => sameText(o, v)).flatMap(o => o.aside ?? [])));

/** The text a window shows: its own, or else the last one written. */
export function shownIn(draft: Draft, window: string): Version | undefined {
  const texts = textsIn(draft);
  const own = draft.versions.find(v => v.window === window);
  return (own && texts.find(t => sameText(t, own))) ?? texts.at(-1);
}

/** A new text from a window, in place of the one it showed. What was put aside stays so. */
export function write(draft: Draft, window: string, text: Text, at: number): Draft {
  const before = shownIn(draft, window);
  return put(draft, window, text, at, before ? [before] : [], before?.aside);
}

/**
 * The reader's choice, in place of all texts. Every other one is put aside,
 * also one that the reader did not see, but not those that are `used` in it.
 */
export function choose(draft: Draft, window: string, text: Text, at: number, used: Text[] = []): Draft {
  const aside = draft.versions.flatMap(v => [v, ...(v.aside ?? [])]).filter(t => !used.some(u => sameText(u, t)));
  return put(draft, window, text, at, draft.versions, aside);
}

/** The same text, without some that were put aside. */
export function dropAside(draft: Draft, window: string, gone: Text[]): Draft {
  const shown = shownIn(draft, window);
  const left = shown?.aside?.filter(t => !gone.some(g => sameText(g, t)));
  return shown && left?.length !== shown.aside?.length ? put(draft, window, shown, shown.at, [shown], left) : draft;
}

/** `instead`: of these words, whichever window wrote them. */
function put(draft: Draft, window: string, text: Text, at: number, instead: Text[], aside: Text[] = []): Draft {
  const n = (draft.seen[window] ?? 0) + 1;
  const version = withAside({ ...plain(text), window, n, at }, aside);
  return { ...draft, versions: [...draft.versions.filter(v => !instead.some(i => sameText(i, v))), version].sort(order), seen: { ...draft.seen, [window]: n } };
}

/** All texts one after the other, each field for itself; equal ones once. */
export function together(texts: Text[]): Text {
  const join = (field: keyof Text) => [...new Set(texts.map(t => t[field].trim()).filter(Boolean))].join('\n\nFrom the other window:\n');
  return { findings: join('findings'), impression: join('impression') };
}

const isString = (v: unknown) => (typeof v === 'string' ? v : '');
/** Every text that can be read, in a list or alone. */
const textsOf = (value: unknown): any[] => (Array.isArray(value) ? value : [value])
    .filter((t: any) => typeof t?.findings === 'string' || typeof t?.impression === 'string')
    .map((t: any) => ({ ...t, findings: isString(t.findings), impression: isString(t.impression) }));

/** A draft as it was read from storage: what is damaged is left out or put right, so that the study opens, typing works and no text that can be read is lost. */
export function soundDraft(value: any): Draft | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const versions = textsOf(value.versions)
    .map((v: any, i) => ({ ...v, window: typeof v.window === 'string' ? v.window : `damaged ${i}`, n: Number.isFinite(v.n) ? v.n : 1, at: Number.isFinite(v.at) ? v.at : 0 }))
    .map((v: any) => withAside(v, textsOf(v.aside)));
  const seen: Draft['seen'] = Object.fromEntries(Object.entries(value.seen ?? {}).filter((e): e is [string, number] => Number.isFinite(e[1])));
  versions.forEach(v => (seen[v.window] = Math.max(seen[v.window] ?? 0, v.n)));
  const s = value.saved;
  const isSaved = s && typeof s.srUid === 'string' && typeof s.text === 'string' && Number.isFinite(s.n) && Number.isFinite(s.at);
  return { versions, seen, ...(isSaved ? { saved: { ...s, images: Array.isArray(s.images) ? s.images : undefined } } : {}) };
}
