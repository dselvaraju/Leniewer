import React, { useSyncExternalStore } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { DicomMetadataStore, utils } from '@ohif/core';
import { Button, Dialog } from '../ui';
import { currentStudyUid } from '../overlays/useStudyRelation';
import { firstInstances, savedTags, savingCheck } from '../worklist/patientMatch';

/**
 * Whose name goes on what is saved to the archive with a study (rule 14 of
 * docs/features/patient-match-and-order.md). A study that names two people is
 * refused; one whose series contradict each other in a detail is asked about.
 */
const formatDate = (d: string) => utils.formatDate(d);
const check = (studyUid: string) => savingCheck(DicomMetadataStore.getStudy(studyUid), formatDate);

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
  const agreed = new Set<string>();
  // More series may come while the reader is asked, so everything is checked again after an answer.
  for (;;) {
    const checks = studyUids.map(uid => ({ uid, ...check(uid) }));
    const refused = checks.find(c => c.twoPeople);
    if (refused) throw new Error(`there is more than one patient in ${whichStudy(refused.uid)}. Nothing was sent`);
    const key = (c: (typeof checks)[number]) => [c.uid, ...c.versions].join('\n');
    const open = checks.find(c => c.versions.length && !agreed.has(key(c)));
    if (!open) return new Map(studyUids.map(uid => [uid, savedTags(DicomMetadataStore.getStudy(uid))]));
    if (!(await ask({ what, study: whichStudy(open.uid), versions: open.versions }))) return undefined;
    agreed.add(key(open));
  }
}

type Question = { what: string; study: string; versions: string[] };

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
  show(undefined);
  reply?.(yes);
};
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
    show(next);
  });
}

function SavingQuestion() {
  const q = useSyncExternalStore(subscribe, () => question);
  return (
    <Dialog open={!!q} onOpenChange={open => !open && settle(false)} title="Patient details differ between series" width={520} data-cy="lw-saving-question">
      {q && (
        <>
          <p className="lw-set-hint">The series of {q.study} do not agree on the patient. The {q.what} will be saved as:</p>
          <p data-cy="lw-saving-as"><strong>{q.versions[0]}</strong></p>
          <p className="lw-set-hint">Other series say:</p>
          <ul data-cy="lw-saving-others">
            {q.versions.slice(1).map(v => <li key={v}>{v}</li>)}
          </ul>
          <div className="lw-dialog-foot">
            <Button variant="secondary" onClick={() => settle(false)} data-cy="lw-saving-cancel">Do not save</Button>
            <Button variant="primary" onClick={() => settle(true)} data-cy="lw-saving-go">Save</Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
