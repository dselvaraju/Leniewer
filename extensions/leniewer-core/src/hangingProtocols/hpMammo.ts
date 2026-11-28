import { Types } from '@ohif/core';
import { grid, hasImages, stackViewport, studyIndex, studyKindRule } from './common';

/**
 * Screening mammography, hung the way breast imagers read it:
 *   1. RCC | LCC over RMLO | LMLO, right breast on the left, chest walls back to back;
 *   2. CC current over CC prior;
 *   3. MLO current over MLO prior.
 * Stages 2 and 3 appear only with a prior. Chest-wall placement and mirroring
 * are applied per image by mammoOrientation.ts, whatever orientation the
 * modality stored.
 */
const view = (code: string, index: number) => ({
  studyMatchingRules: [studyIndex(index)],
  seriesMatchingRules: [
    hasImages,
    { attribute: 'leniewerBreastImage', required: true, constraint: { equals: { value: code } } },
    // Several images of one view (e.g. a repeat): take the latest.
    { attribute: 'InstanceNumber', weight: 1, constraint: { greaterThan: { value: 0 } } },
  ],
});

const VIEWS = ['RCC', 'LCC', 'RMLO', 'LMLO'];
const selectors = Object.fromEntries(
  VIEWS.flatMap(v => [
    [v, view(v, 0)],
    [`${v}Prior`, view(v, 1)],
  ])
);

const hpMammo: Types.HangingProtocol.Protocol = {
  id: '@leniewer/hp-mammo',
  name: 'Mammography',
  description: 'Screening 4-up, then CC and MLO against the prior',
  numberOfPriorsReferenced: 1,
  protocolMatchingRules: [studyKindRule('MG', 2000)],
  toolGroupIds: ['default'],
  displaySetSelectors: selectors,
  defaultViewport: {
    viewportOptions: { viewportType: 'stack', toolGroupId: 'default', allowUnmatchedView: true },
    displaySets: [{ id: 'RCC', matchedDisplaySetsIndex: -1 }],
  },
  stages: [
    {
      id: 'screening',
      name: 'CC and MLO',
      viewportStructure: grid(2, 2),
      stageActivation: { enabled: { minViewportsMatched: 2 } },
      viewports: ['RCC', 'LCC', 'RMLO', 'LMLO'].map(id => stackViewport(id)),
    },
    {
      id: 'cc-prior',
      name: 'CC current vs prior',
      viewportStructure: grid(2, 2),
      stageActivation: { enabled: { minViewportsMatched: 4 } },
      viewports: ['RCC', 'LCC', 'RCCPrior', 'LCCPrior'].map(id => stackViewport(id)),
    },
    {
      id: 'mlo-prior',
      name: 'MLO current vs prior',
      viewportStructure: grid(2, 2),
      stageActivation: { enabled: { minViewportsMatched: 4 } },
      viewports: ['RMLO', 'LMLO', 'RMLOPrior', 'LMLOPrior'].map(id => stackViewport(id)),
    },
  ],
};

export default hpMammo;
