import React from 'react';
import { Icon } from '../ui';
import { RELATION_LABEL, StudyRelation } from '../worklist/patientMatch';
import { useStudyMatch } from './useStudyRelation';

/** Said by shape as well as by colour. */
export const RELATION_ICON: Record<StudyRelation, string> = {
  current: 'current',
  prior: 'prior',
  newer: 'newer',
  'same-day': 'same-day',
  undated: 'undated',
  unconfirmed: 'warning',
  different: 'warning',
  unknown: 'undated',
};

/**
 * Says which study a pane shows. Shown as soon as anything but the study being
 * read is open, so a comparison can never be read the wrong way round.
 */
export function StudyTag({ instance, servicesManager }: { instance: any; servicesManager: any }) {
  const match = useStudyMatch(servicesManager, instance);
  if (!match) return null;
  const { relation, gap } = match;
  return (
    <span className="lw-vp-tag" data-relation={relation} data-cy="lw-viewport-study-tag">
      <Icon name={RELATION_ICON[relation]} size={13} />
      <span>
        {RELATION_LABEL[relation]}
        {gap && <span className="lw-vp-gap"><span> · </span>{gap}</span>}
      </span>
    </span>
  );
}
