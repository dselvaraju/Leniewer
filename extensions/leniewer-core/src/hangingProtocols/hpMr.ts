import { Types } from '@ohif/core';
import { grid, hasImages, stackViewport, studyIndex, studyKindRule } from './common';

/**
 * MR: the four sequences a reader wants first in a 2x2, localizers left out.
 * Order: T1 post-contrast, T2, FLAIR, diffusion; then plain T1, ADC, SWI and
 * anything else. With a prior, a second stage puts the first two sequences
 * of current over prior.
 */
const ranked = (index: number) => ({
  studyMatchingRules: [studyIndex(index)],
  seriesMatchingRules: [
    hasImages,
    { attribute: 'leniewerMrSequence', required: true, constraint: { doesNotEqual: { value: 'LOC' } } },
    ...(
      [
        ['T1C', 80],
        ['T2', 70],
        ['FLAIR', 60],
        ['DWI', 50],
        ['T1', 40],
        ['ADC', 30],
        ['SWI', 20],
        ['OTHER', 10],
      ] as const
    ).map(([value, weight]) => ({
      attribute: 'leniewerMrSequence',
      weight,
      constraint: { equals: { value } },
    })),
  ],
});

const hpMr: Types.HangingProtocol.Protocol = {
  id: '@leniewer/hp-mr',
  name: 'MR sequences',
  description: 'T1 post, T2, FLAIR and diffusion in a 2x2',
  numberOfPriorsReferenced: 1,
  protocolMatchingRules: [studyKindRule('MR', 2000)],
  toolGroupIds: ['default'],
  displaySetSelectors: { mr: ranked(0), mrPrior: ranked(1) },
  defaultViewport: {
    viewportOptions: { viewportType: 'stack', toolGroupId: 'default', allowUnmatchedView: true },
    displaySets: [{ id: 'mr', matchedDisplaySetsIndex: -1 }],
  },
  stages: [
    {
      id: 'sequences',
      name: 'Sequences 2x2',
      viewportStructure: grid(2, 2),
      stageActivation: { enabled: { minViewportsMatched: 3 } },
      viewports: [0, 1, 2, 3].map(i => stackViewport('mr', {}, i)),
    },
    {
      id: 'two',
      name: 'Two sequences',
      viewportStructure: grid(1, 2),
      stageActivation: { enabled: { minViewportsMatched: 2 } },
      viewports: [0, 1].map(i => stackViewport('mr', {}, i)),
    },
    {
      id: 'prior',
      name: 'Current vs prior',
      viewportStructure: grid(2, 2),
      stageActivation: { enabled: { minViewportsMatched: 4 } },
      viewports: [stackViewport('mr'), stackViewport('mr', {}, 1), stackViewport('mrPrior'), stackViewport('mrPrior', {}, 1)],
    },
  ],
};

export default hpMr;
