import { OpenProblem } from './problem';

export const SIGN_IN_AGAIN = 'Sign in again, then try again. If it is still refused, ask who may open this patient’s studies.';

/** Whether the archive answered that the user may not have it (401 or 403), in any shape the engine reports it. */
export function isRefusal(error: any): boolean {
  const cause = error?.error ?? error;
  // The streaming reader puts the answer in words only.
  if (/got status 40[13]\b/.test(String(cause?.message ?? ''))) return true;
  return [error?.status, cause?.status, error?.request?.status, cause?.request?.status].some(s => s === 401 || s === 403);
}

/** What the engine's reader says when the data arrived and is itself at fault. */
const BAD_DATA =
  /decod|pixel data is missing|invalid response|same length|no image frame|codestream|marker|out of bounds|outside the bounds|invalid typed array/i;

/**
 * Why an image did not load. Only a fault known to be in the data is called
 * damage; anything else, such as a lost network, can be tried again.
 */
export function imageProblem(error: any): OpenProblem {
  const cause = error?.error ?? error;
  const text = String(cause?.message ?? cause ?? '');
  if (isRefusal(error)) return new OpenProblem('failed', 'The archive did not accept your sign-in for this image.', SIGN_IN_AGAIN);
  if (/no decoder/i.test(text)) return new OpenProblem('unsupported', 'The image is stored in a format Leniewer does not read.');
  if (BAD_DATA.test(text)) return new OpenProblem('damaged', 'The image cannot be read.');
  return new OpenProblem('failed', 'The image did not arrive from the archive.');
}

export type VolumeCount = {
  name: string;
  total: number;
  have: number;
  /** Failed, or given up on and drawn as empty. */
  failed: number;
  stalled: boolean;
  /** Every image that is not there is really drawn as empty. */
  blanked: boolean;
};

/**
 * What to say about one series drawn as a volume.
 * `empty`: nothing to draw. `partial`: images are missing. `loading`: the rest is still coming.
 */
export function volumeState({ total, have, failed, stalled }: VolumeCount): 'complete' | 'loading' | 'partial' | 'empty' {
  if (have >= total) return 'complete';
  if (!failed && !stalled) return 'loading';
  return have ? 'partial' : 'empty';
}

export function volumeText(v: VolumeCount): string {
  const missing = v.total - v.have;
  switch (volumeState(v)) {
    case 'complete':
      return '';
    case 'loading':
      return `Loading ${v.name}: ${missing} of ${v.total} images still to come`;
    case 'empty':
      return `${v.name}: none of the ${v.total} images could be loaded.`;
    default: {
      const waiting = v.stalled ? 0 : missing - v.failed;
      const now = missing - waiting;
      return (
        `${v.name}: ${now} of ${v.total} images ${now === 1 ? 'is' : 'are'} missing and could not be loaded.` +
        (waiting ? ` ${waiting} more still loading.` : '')
      );
    }
  }
}

/** What the gap looks like, claimed only when it is so. */
export const gapText = (counts: VolumeCount[]): string =>
  counts.filter(c => volumeState(c) !== 'complete').every(c => c.blanked)
    ? 'The gap is drawn as empty. Do not read or measure across it.'
    : 'The gap may look like tissue. Do not read or measure on this view.';
