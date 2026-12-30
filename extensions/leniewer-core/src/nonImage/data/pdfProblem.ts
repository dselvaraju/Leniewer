import { OpenProblem } from './problem';

export const READER_STOPPED = 'PDF worker stopped';

/** Only what the reader itself finds wrong in the document is damage; a reader that failed can be tried again. */
export function pdfProblem(e: any): OpenProblem {
  if (e instanceof OpenProblem) return e;
  if (e?.name === 'PasswordException') return new OpenProblem('unsupported', 'The document is locked with a password.');
  const text = `${e?.name} ${e?.message} ${e?.details ?? ''}`;
  if (/InvalidPDF|FormatError|XRef|MissingDataException|invalid pdf|bad (?:end|xref|token)|structure/i.test(text)) {
    return new OpenProblem('damaged', 'The document cannot be read.');
  }
  return new OpenProblem('failed', 'The document arrived, but the part of Leniewer that reads it did not work.');
}
