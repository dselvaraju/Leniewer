import { currentStudyUid } from '../overlays/useStudyRelation';
import type { Press } from './reviewNotes';
import { reviewStore } from './reviewStore';

export function getReportActions({ servicesManager }) {
  return {
    /** Opens the review of the current study's report, on one of its buttons if asked. */
    leniewerReviewReport: ({ focus }: { focus?: Press } = {}) => {
      const studyUid = currentStudyUid() ?? servicesManager.services.displaySetService.getActiveDisplaySets()[0]?.StudyInstanceUID;
      if (studyUid) reviewStore.open(studyUid, focus);
    },
  };
}
