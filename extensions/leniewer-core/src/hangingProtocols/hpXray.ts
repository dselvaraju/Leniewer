import { Types } from '@ohif/core';
import { grid, hasImages, stackViewport, studyIndex, studyKindRule } from './common';

/**
 * Projection radiographs (CR, DX):
 *   - with a prior: current frontal | prior frontal (the comparison readers make first);
 *   - frontal | lateral of the current study;
 *   - otherwise one image.
 * The first stage whose viewports all fill is shown; the others stay one
 * key press away (next / previous stage).
 */
const frontal = (index: number) => ({
  studyMatchingRules: [studyIndex(index)],
  seriesMatchingRules: [
    hasImages,
    { attribute: 'leniewerXrayView', weight: 20, constraint: { equals: { value: 'PA' } } },
    { attribute: 'leniewerXrayView', weight: 15, constraint: { equals: { value: 'AP' } } },
    { attribute: 'leniewerXrayView', required: true, constraint: { doesNotEqual: { value: 'LAT' } } },
  ],
});

const lateral = (index: number) => ({
  studyMatchingRules: [studyIndex(index)],
  seriesMatchingRules: [
    hasImages,
    { attribute: 'leniewerXrayView', required: true, constraint: { equals: { value: 'LAT' } } },
  ],
});

const anyImage = {
  studyMatchingRules: [studyIndex(0)],
  seriesMatchingRules: [hasImages],
};

const hpXray: Types.HangingProtocol.Protocol = {
  id: '@leniewer/hp-xray',
  name: 'Radiograph',
  description: 'Frontal against the prior, frontal and lateral, or one image',
  numberOfPriorsReferenced: 1,
  protocolMatchingRules: [studyKindRule('XR', 2000)],
  toolGroupIds: ['default'],
  displaySetSelectors: {
    frontal: frontal(0),
    frontalPrior: frontal(1),
    lateral: lateral(0),
    anyImage,
  },
  defaultViewport: {
    viewportOptions: { viewportType: 'stack', toolGroupId: 'default', allowUnmatchedView: true },
    displaySets: [{ id: 'anyImage', matchedDisplaySetsIndex: -1 }],
  },
  stages: [
    {
      id: 'prior',
      name: 'Current vs prior',
      viewportStructure: grid(1, 2),
      stageActivation: { enabled: { minViewportsMatched: 2 } },
      viewports: [stackViewport('frontal'), stackViewport('frontalPrior')],
    },
    {
      id: 'views',
      name: 'Frontal and lateral',
      viewportStructure: grid(1, 2),
      stageActivation: { enabled: { minViewportsMatched: 2 } },
      viewports: [stackViewport('frontal'), stackViewport('lateral')],
    },
    {
      id: 'single',
      name: 'Single image',
      viewportStructure: grid(1, 1),
      viewports: [stackViewport('anyImage')],
    },
  ],
};

export default hpXray;
