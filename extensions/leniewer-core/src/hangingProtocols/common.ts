/** Shared pieces of Leniewer's hanging protocols. */
/** 0 is the study being read, 1 the prior to compare with. No other study matches either (see patientMatch.ts). */
export const studyIndex = (index: number) => ({
  attribute: 'leniewerStudyOrder',
  required: true,
  constraint: { equals: { value: index } },
});

export const hasImages = {
  attribute: 'numImageFrames',
  required: true,
  constraint: { greaterThan: { value: 0 } },
};

/** Matches studies of one kind (MG, XR, MR …), see attributes.ts. */
export const studyKindRule = (kind: string, weight: number) => ({
  id: `StudyKind${kind}`,
  weight,
  attribute: 'leniewerStudyKind',
  required: true,
  constraint: { equals: { value: kind } },
});

export const stackViewport = (id: string, extra: Record<string, unknown> = {}, matchedDisplaySetsIndex = 0) => ({
  viewportOptions: {
    viewportType: 'stack',
    toolGroupId: 'default',
    allowUnmatchedView: true,
    ...extra,
  },
  displaySets: [{ id, matchedDisplaySetsIndex }],
});

export const grid = (rows: number, columns: number) => ({
  layoutType: 'grid',
  properties: { rows, columns },
});
