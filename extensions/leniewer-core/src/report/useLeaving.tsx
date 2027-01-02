import React, { useEffect, useState } from 'react';
import { currentStudyUid } from '../overlays/useStudyRelation';
import { Button, Dialog } from '../ui';
import { reportStore } from './reportStore';
import { findingsToLose } from './reportSync';

/** Leaving the study asks first where a report was begun and findings would be lost. */
export function useLeaving(services: any, go: () => void) {
  const [losing, setLosing] = useState(0);
  const toLose = () => findingsToLose(services, currentStudyUid() ?? '');

  useEffect(() => {
    const ask = (e: BeforeUnloadEvent) => (toLose() > 0 || reportStore.onlyHere(currentStudyUid() ?? '')) && e.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [services]); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = () => {
    const n = toLose();
    if (n) setLosing(n);
    else go();
  };
  const question = (
    <Dialog open={losing > 0} onOpenChange={() => setLosing(0)} title="Leave this study?" width={460} data-cy="lw-leaving-question">
      <p>
        {losing === 1 ? '1 finding is not in a saved report and will be lost.' : `${losing} findings are not in a saved report and will be lost.`} Text and key images stay on this workstation.
      </p>
      <div className="lw-dialog-foot">
        <Button variant="primary" autoFocus onClick={() => setLosing(0)} data-cy="lw-leaving-stay">Stay</Button>
        <Button variant="secondary" onClick={go} data-cy="lw-leaving-go">Leave</Button>
      </div>
    </Dialog>
  );
  return { leave, question };
}
