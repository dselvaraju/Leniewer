import React from 'react';

/**
 * Top-right viewport tag that says which study the viewport shows: Current in
 * Iris, Prior in the prior colour. Shown only when more than one study is open,
 * so a comparison can never be read the wrong way round.
 */
/**
 * Right-breast mammograms hang chest wall on the right of the pane, so the
 * top-right corner is over tissue: there the tag moves to the top-left, over air.
 */
const isRightBreast = (ri: any) =>
  ri?.Modality === 'MG' && String(ri?.ImageLaterality ?? ri?.Laterality ?? '').toUpperCase() === 'R';

function tag({ referenceInstance, servicesManager }) {
  const studyUid = referenceInstance?.StudyInstanceUID;
  if (!studyUid) return null;
  const { displaySetService } = servicesManager.services;
  const studies = new Set(displaySetService.getActiveDisplaySets().map(ds => ds.StudyInstanceUID));
  if (studies.size < 2) return null;
  const current = new URLSearchParams(window.location.search).get('StudyInstanceUIDs')?.split(',')[0];
  const isPrior = !!current && studyUid !== current;
  return (
    <span className="lw-vp-tag" data-prior={isPrior} data-cy="lw-viewport-study-tag">
      {isPrior ? 'Prior' : 'Current'}
    </span>
  );
}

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
