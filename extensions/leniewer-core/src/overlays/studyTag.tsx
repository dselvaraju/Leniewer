import React from 'react';
import { RELATION_LABEL } from '../worklist/patientMatch';
import { useStudyMatch } from './useStudyRelation';

/**
 * Right-breast mammograms hang chest wall on the right of the pane, so the
 * top-right corner is over tissue: there the tag moves to the top-left, over air.
 */
const isRightBreast = (ri: any) =>
  ri?.Modality === 'MG' && String(ri?.ImageLaterality ?? ri?.Laterality ?? '').toUpperCase() === 'R';

/**
 * Top-right viewport tag that says which study the viewport shows. Shown as
 * soon as anything but the study being read is open, so a comparison can never
 * be read the wrong way round.
 */
export function StudyTag({ instance, servicesManager }: { instance: any; servicesManager: any }) {
  const relation = useStudyMatch(servicesManager, instance)?.relation;
  if (!relation) return null;
  return (
    <span className="lw-vp-tag" data-relation={relation} data-cy="lw-viewport-study-tag">
      {RELATION_LABEL[relation]}
    </span>
  );
}

const tag = ({ referenceInstance, servicesManager }) => <StudyTag instance={referenceInstance} servicesManager={servicesManager} />;

export const studyTagItem = {
  id: 'LeniewerStudyTag',
  title: 'Current or prior study',
  contentF: props => (isRightBreast(props.referenceInstance) ? null : tag(props)),
};

export const studyTagLeftItem = {
  id: 'LeniewerStudyTagLeft',
  title: 'Current or prior study',
  contentF: props => (isRightBreast(props.referenceInstance) ? tag(props) : null),
};
