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
    return n.type === 'error' || crash ? FAULT : { title: 'Leniewer', message: 'A step did not finish. Check the result.' };
  }
  return { title, message };
}

export const FAULT: Notice = {
  title: 'A step did not finish',
  message: 'Check what is on screen before you rely on it, and try again. If it keeps happening, reload the page.',
};

/** Faults that are already explained where they happened, or that harm nothing. */
export function explainedElsewhere(error: unknown): boolean {
  const e: any = (error as any)?.error ?? error;
  if (!e || e.name === 'AbortError') return true;
  if (typeof XMLHttpRequest !== 'undefined' && (e instanceof XMLHttpRequest || e.request instanceof XMLHttpRequest)) return true;
  return /ResizeObserver loop|Failed to fetch|Couldn't retrieve|request failed|network ?error|decod(?:e|er|ing)\b|pixel data is missing|invalid response|the same length|cancell?ed/i.test(
    String(e.message ?? e)
  );
}
