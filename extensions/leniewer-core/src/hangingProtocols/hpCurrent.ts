import { Types } from '@ohif/core';
import { stackViewport, studyIndex } from './common';

/** Segmentations follow between panes with the same frame of reference, as in the engine's default. */
const syncGroups = [
  { type: 'hydrateseg', id: 'sameFORId', source: true, target: true, options: { matchingRules: ['sameFOR'] } },
];

/**
 * One pane with the study being read. Takes the place of the engine's own
 * default, which takes the best series of any open study, whoever it belongs to.
 */
const hpCurrent: Types.HangingProtocol.Protocol = {
  id: 'default',
  name: 'Current study',
  description: 'The study being read, in one pane',
  numberOfPriorsReferenced: 0,
  protocolMatchingRules: [],
  toolGroupIds: ['default'],
  displaySetSelectors: {
    defaultDisplaySetId: {
      studyMatchingRules: [studyIndex(0)],
      seriesMatchingRules: [
        { attribute: 'numImageFrames', weight: 10, constraint: { greaterThan: { value: 0 } } },
        { attribute: 'isDisplaySetFromUrl', weight: 20, constraint: { equals: true } },
      ],
    },
  },
  defaultViewport: {
    viewportOptions: { viewportType: 'stack', toolGroupId: 'default', allowUnmatchedView: true, syncGroups },
    displaySets: [{ id: 'defaultDisplaySetId', matchedDisplaySetsIndex: -1 }],
  },
  stages: [
    {
      name: 'default',
      viewportStructure: { layoutType: 'grid', properties: { rows: 1, columns: 1 } },
      viewports: [stackViewport('defaultDisplaySetId', { viewportId: 'default', initialImageOptions: { custom: 'sopInstanceLocation' }, syncGroups })],
    },
  ],
};

export default hpCurrent;
