import React, { useSyncExternalStore } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { DicomMetadataStore, utils } from '@ohif/core';
import { Button, Dialog } from '../ui';
import { currentStudyUid } from '../overlays/useStudyRelation';
import { seriesNotLoaded } from '../errors/studyLoad';
import { firstInstances, savedAs, savedTags, savingCheck, uncheckedText } from '../worklist/patientMatch';

/**
 * Whose name goes on what is saved to the archive with a study (rule 14 of
 * docs/features/patient-match-and-order.md). A study that names two people is
 * refused; one whose series contradict each other in a detail, or are not all
 * here to be checked, is asked about.
 */
const formatDate = (d: string) => utils.formatDate(d);
const check = (studyUid: string) => savingCheck(DicomMetadataStore.getStudy(studyUid), formatDate);

/** The versions of the patient's details, the one to be saved first; empty when the series agree. */
export const patientVersions = (studyUid: string): string[] => check(studyUid).versions;

export const namesTwoPeople = (studyUid: string): boolean => check(studyUid).twoPeople;

const whichStudy = (studyUid: string) => {
  if (studyUid === currentStudyUid()) return 'this study';
  const date = firstInstances(DicomMetadataStore.getStudy(studyUid)).map(i => i.StudyDate).find(Boolean);
  return date ? `the study of ${formatDate(date)}` : 'another open study';
};

/**
 * The tags to save each study with. Every study is checked before the first is
 * answered for, so that nothing is sent when one is refused (throws), or when
 * the reader does not go on (undefined).
 */
export async function tagsForSaving(studyUids: string[], what: string): Promise<Map<string, Record<string, any>> | undefined> {
  /** Per study, the details the reader agreed to. */
  const agreed = new Map<string, string>();
  // More series may come while the reader is asked, so everything is checked again after an answer.
  for (;;) {
    const checks = studyUids.map(uid => {
      const { twoPeople, versions } = check(uid);
      const study = DicomMetadataStore.getStudy(uid);
      return { uid, twoPeople, unchecked: uncheckedText(seriesNotLoaded(uid)), versions: versions.length ? versions : [savedAs(study, formatDate)] };
    });
    const refused = checks.find(c => c.twoPeople);
    if (refused) throw new Error(`there is more than one patient in ${whichStudy(refused.uid)}. Nothing was sent`);
    const open = checks.find(c => (c.versions.length > 1 || c.unchecked.length) && agreed.get(c.uid) !== c.versions.join('\n'));
    if (!open) return new Map(studyUids.map(uid => [uid, savedTags(DicomMetadataStore.getStudy(uid))]));
    if (!(await ask({ what, study: whichStudy(open.uid), versions: open.versions, unchecked: open.unchecked }))) return undefined;
    agreed.set(open.uid, open.versions.join('\n'));
  }
}

/** `versions`: the one to be saved, then those that contradict it. `unchecked`: what is not here. */
type Question = { what: string; study: string; versions: string[]; unchecked: string[] };

let question: Question | undefined;
let answer: ((yes: boolean) => void) | undefined;
let root: Root | undefined;
const listeners = new Set<() => void>();
const show = (next?: Question) => {
  question = next;
  listeners.forEach(l => l());
};
const settle = (yes: boolean) => {
  const reply = answer;
  answer = undefined;
  window.removeEventListener('keydown', onKey, true);
  show(undefined);
  reply?.(yes);
};
/**
 * Escape, from the first moment the question can be seen. The dialog's own
 * listener comes only after it is drawn, which on a slow machine is too late.
 */
function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  settle(false);
}
/** The reader left the study: nothing is saved. */
export const cancelSavingQuestion = () => settle(false);
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

function ask(next: Question): Promise<boolean> {
  settle(false);
  if (!root) {
    const host = document.createElement('div');
    host.id = 'leniewer-saving-host';
    document.body.appendChild(host);
    root = createRoot(host);
    root.render(<SavingQuestion />);
  }
  return new Promise(resolve => {
    answer = resolve;
    window.addEventListener('keydown', onKey, true);
    show(next);
  });
}

function SavingQuestion() {
  const q = useSyncExternalStore(subscribe, () => question);
  const differ = !!q && q.versions.length > 1;
  return (
    <Dialog open={!!q} onOpenChange={open => !open && settle(false)} title={differ ? 'Patient details differ between series' : 'Not every series was checked'} width={520} data-cy="lw-saving-question">
      {q && (
        <>
          {q.unchecked.map(text => <p key={text} data-cy="lw-saving-unchecked"><strong>{text}</strong></p>)}
          <p className="lw-set-hint">
            {differ ? `The series of ${q.study} do not agree on the patient. The ${q.what} will be saved as:` : `The ${q.what} of ${q.study} will be saved as:`}
          </p>
          <p data-cy="lw-saving-as"><strong>{q.versions[0]}</strong></p>
          {differ && (
            <>
              <p className="lw-set-hint">Other series say:</p>
              <ul data-cy="lw-saving-others">
                {q.versions.slice(1).map(v => <li key={v}>{v}</li>)}
              </ul>
            </>
          )}
          <div className="lw-dialog-foot">
            <Button variant="secondary" onClick={() => settle(false)} data-cy="lw-saving-cancel">Do not save</Button>
            <Button variant="primary" onClick={() => settle(true)} data-cy="lw-saving-go">Save</Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
