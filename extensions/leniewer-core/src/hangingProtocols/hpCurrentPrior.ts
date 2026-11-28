import { Types } from '@ohif/core';

/**
 * Current vs. most recent prior, side by side.
 *
 * Matches when the study list passes a prior (studyInstanceUIDsIndex 1). The
 * left viewport shows the best current series, the right shows the matching
 * prior series. Falls back to the default single-viewport protocol otherwise.
 */
const imageSeriesRules = [
  {
    attribute: 'numImageFrames',
    constraint: { greaterThan: { value: 0 } },
  },
  {
    // Prefer series explicitly requested in the URL
    attribute: 'isDisplaySetFromUrl',
    weight: 20,
    constraint: { equals: true },
  },
  {
    // Prefer volumetric (reconstructable) series for cross-sectional reads
    attribute: 'isReconstructable',
    weight: 10,
    constraint: { equals: { value: true } },
  },
  {
    // On a PET/CT, compare the CT: anatomy is what current vs prior reads first,
    // and the PET is one click away (Fusion). Ties go to the series order.
    attribute: 'Modality',
    weight: 5,
    constraint: { doesNotEqual: { value: 'PT' } },
  },
];

const studyIndexRule = (index: number) => ({
  attribute: 'studyInstanceUIDsIndex',
  from: 'options',
  required: true,
  constraint: { equals: { value: index } },
});

const viewportFor = (displaySetId: string) => ({
  viewportOptions: {
    viewportType: 'stack',
    toolGroupId: 'default',
    allowUnmatchedView: true,
  },
  displaySets: [{ id: displaySetId }],
});

const hpCurrentPrior: Types.HangingProtocol.Protocol = {
  id: '@leniewer/hp-current-prior',
  name: 'Current vs prior',
  description: 'Current study on the left, most recent prior on the right',
  numberOfPriorsReferenced: 1,
  protocolMatchingRules: [
    {
      id: 'HasPrior',
      weight: 1000,
      attribute: 'StudyInstanceUID',
      from: 'prior',
      required: true,
      constraint: { notNull: true },
    },
  ],
  toolGroupIds: ['default'],
  displaySetSelectors: {
    currentDisplaySetId: {
      studyMatchingRules: [studyIndexRule(0)],
      seriesMatchingRules: imageSeriesRules,
    },
    priorDisplaySetId: {
      studyMatchingRules: [studyIndexRule(1)],
      seriesMatchingRules: imageSeriesRules,
    },
  },
  defaultViewport: {
    viewportOptions: {
      viewportType: 'stack',
      toolGroupId: 'default',
      allowUnmatchedView: true,
    },
    displaySets: [{ id: 'currentDisplaySetId', matchedDisplaySetsIndex: -1 }],
  },
  stages: [
    {
      name: '1x2 current | prior',
      stageActivation: { enabled: { minViewportsMatched: 2 } },
      viewportStructure: {
        layoutType: 'grid',
        properties: { rows: 1, columns: 2 },
      },
      viewports: [viewportFor('currentDisplaySetId'), viewportFor('priorDisplaySetId')],
    },
  ],
};

export default hpCurrentPrior;
