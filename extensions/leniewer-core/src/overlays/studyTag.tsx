import React from 'react';
import { RELATION_LABEL } from '../worklist/patientMatch';
import { useStudyRelation } from './useStudyRelation';

/**
 * Right-breast mammograms hang chest wall on the right of the pane, so the
 * top-right corner is over tissue: there the tag moves to the top-left, over air.
 */
const isRightBreast = (ri: any) =>
  ri?.Modality === 'MG' && String(ri?.ImageLaterality ?? ri?.Laterality ?? '').toUpperCase() === 'R';

/**
 * Top-right viewport tag that says which study the viewport shows: Current in
 * Iris, Prior in the prior colour, and Different patient as a warning. Shown
 * only when more than one study is open, so a comparison can never be read the
 * wrong way round.
 */
export function StudyTag({ instance, servicesManager }: { instance: any; servicesManager: any }) {
  const relation = useStudyRelation(servicesManager, instance);
  if (!relation) return null;
  return (
    <span className="lw-vp-tag" data-prior={relation !== 'current'} data-relation={relation} data-cy="lw-viewport-study-tag">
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
