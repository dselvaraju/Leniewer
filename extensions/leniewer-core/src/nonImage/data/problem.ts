/**
 * Why an item could not be shown. The three kinds are different messages to
 * the reader: `unsupported` (Leniewer cannot show this), `failed` (it did not
 * arrive; trying again can help) and `damaged` (it arrived, but is not whole).
 */
export type ProblemKind = 'unsupported' | 'failed' | 'damaged';

export class OpenProblem extends Error {
  kind: ProblemKind;
  /** `reason` is shown to the reader: plain words, no codes, addresses or UIDs. */
  constructor(kind: ProblemKind, reason: string) {
    super(reason);
    this.name = 'OpenProblem';
    this.kind = kind;
  }
}
