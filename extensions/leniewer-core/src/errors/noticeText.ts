/** Text meant for engineers: names of the engine, addresses, exceptions, UIDs, status codes. */
const TECHNICAL = [
  /ohif|cornerstone|vtk|webgl|github|something went wrong|https?:|status \d{3}|\d+(?:\.\d+){5,}/i,
  /[A-Z]\w*(?:Error|Exception)\b|\bundefined\b|\bnull\b|\bat \w+[.(]/,
];

const isTechnical = (text: string) => TECHNICAL.some(t => t.test(text));

export type Notice = { title: string; message: string };

/** What the reader is shown for a message raised by the engine or by Leniewer. */
export function noticeText(n: { id?: unknown; title?: unknown; message?: unknown; type?: string }): Notice {
  const title = typeof n.title === 'string' ? n.title : '';
  const message = typeof n.message === 'string' ? n.message : '';
  const crash = typeof n.id === 'string' && n.id.startsWith('error-');
  if (crash || isTechnical(`${title} ${message}`)) {
    // "Could not save the report: <exception>" still says what matters.
    const [what, detail] = message.split(/: (.*)/s);
    if (!crash && detail && what && !isTechnical(`${title} ${what}`)) return { title, message: `${what}.` };
    if (n.type === 'error' || crash) return FAULT;
    // Not a fault, so it must not be told as one: only the engineers' words are taken out.
    const own = title && !isTechnical(title) ? title : 'Leniewer';
    return { title: own, message: n.type === 'success' ? 'Done.' : n.type === 'warning' ? 'Check the result before you rely on it.' : 'There is a technical note about this step.' };
  }
  return { title, message };
}

export const FAULT: Notice = {
  title: 'A step did not finish',
  message: 'Check what is on screen before you rely on it, and try again. If it keeps happening, reload the page.',
};

const explained = new WeakSet<object>();

/** For a failed request that has its own message on screen: the fault itself needs no second one. */
export function markExplained(error: any) {
  for (const e of [error, error?.error, error?.request]) if (e && typeof e === 'object') explained.add(e);
}

/** Faults that are explained where they happened, or that harm nothing. Anything else is told to the reader. */
export function explainedElsewhere(error: unknown): boolean {
  const e: any = (error as any)?.error ?? error;
  if (!e || e.name === 'AbortError') return true;
  if ([error, e, e.request].some(x => x && typeof x === 'object' && explained.has(x))) return true;
  return /ResizeObserver loop|cancell?ed/i.test(String(e.message ?? e));
}
