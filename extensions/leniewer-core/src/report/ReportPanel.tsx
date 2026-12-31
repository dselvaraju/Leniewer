import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { Button } from '../ui';
import { keyImageStore } from '../keyImages/keyImageStore';
import { namesTwoPeople } from '../saving/whoseStudy';
import { keyImageSync } from '../keyImages/keyImageSync';
import { useFindingsChanged } from '../findings/findings';
import { FindingWords } from '../findings/FindingRow';
import { day } from '../ui/dates';
import { reportContents } from './collect';
import { reportStore } from './reportStore';
import { notOpenHere, refusedText, reportStatus } from './reportSync';
import { leavesOutText, leftOutText, NO_REPORTS_HERE, notOpenText, STATUS_TEXT } from './status';

/** The study the report is for: the current (first) study of the session. */
export function useReportStudy() {
  const { servicesManager } = useSystem();
  const { displaySetService } = servicesManager.services;
  const [, force] = useState(0);
  useEffect(() => {
    const sub = displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, () => force(n => n + 1));
    return () => sub.unsubscribe();
  }, [displaySetService]);
  const params = new URLSearchParams(window.location.search);
  const fromUrl = (params.get('StudyInstanceUIDs') ?? params.get('studyInstanceUIDs') ?? '').split(',')[0];
  return fromUrl || displaySetService.getActiveDisplaySets()[0]?.StudyInstanceUID;
}

/**
 * Right panel "Report": findings and impression for the current study, with
 * its measurements and key images listed live. Saving and printing go through
 * the review (ReportReview.tsx).
 */
export function ReportPanel() {
  const { servicesManager, commandsManager, extensionManager } = useSystem();
  const { services } = servicesManager;
  useFindingsChanged(services);
  const studyUid = useReportStudy();
  useSyncExternalStore(reportStore.subscribe, reportStore.getVersion);
  useSyncExternalStore(keyImageStore.subscribe, keyImageStore.getVersion);

  if (!studyUid) return <div className="lw-keys" data-cy="leniewer-report-panel" />;
  const report = reportStore.get(studyUid);
  const status = reportStatus(services, studyUid);
  const { measurements, keyImages, leftOut } = reportContents(services, studyUid);
  const notOpen = notOpenHere(services, studyUid);
  const canSave = keyImageSync.canSave(extensionManager);

  return (
    <div className="lw-keys" data-cy="leniewer-report-panel" style={{ overflowY: 'auto' }}>
      <div className="lw-keys-head">
        <span className="lw-keys-title">Findings</span>
      </div>
      <textarea
        aria-label="Findings"
        data-cy="leniewer-report-findings"
        className="lw-textarea"
        rows={5}
        value={report.findings}
        placeholder="Describe the findings."
        onChange={e => reportStore.edit(studyUid, { findings: e.target.value })}
      />

      {measurements.length > 0 && (
        <>
          <div className="lw-keys-head" style={{ marginTop: 12 }}>
            <span className="lw-keys-title">Measurements ({measurements.length})</span>
          </div>
          <ul className="lw-keys-list" data-cy="leniewer-report-measurements">
            {measurements.map(m => (
              <li key={m.uid} className="lw-finding">
                <button
                  type="button"
                  className="lw-finding-main"
                  onClick={() => commandsManager.run('jumpToMeasurement', { uid: m.uid })}
                >
                  <FindingWords label={m.label || m.tool} values={m.values} where={[m.label && m.tool, m.where].filter(Boolean).join(' · ')} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="lw-keys-head" style={{ marginTop: 12 }}>
        <span className="lw-keys-title">Impression</span>
      </div>
      <textarea
        aria-label="Impression"
        data-cy="leniewer-report-impression"
        className="lw-textarea"
        rows={3}
        value={report.impression}
        placeholder="Conclusion and recommendation."
        onChange={e => reportStore.edit(studyUid, { impression: e.target.value })}
      />
      <p className="lw-set-hint" data-cy="leniewer-report-keyimages">
        {keyImages.length
          ? `${keyImages.length} key image${keyImages.length === 1 ? '' : 's'} will be attached.`
          : 'Flag key images with K to attach them.'}
      </p>
      {leftOut.length > 0 && (
        <p className="lw-set-hint" data-cy="lw-report-left-out">
          Not in this report: {leftOutText(leftOut, day)}.
        </p>
      )}
      {notOpen === 'unknown' && (
        <p className="lw-match-note" data-cy="lw-report-not-read">
          The saved report was not read here. It may have findings and key images that are not shown.
        </p>
      )}
      {notOpenText(notOpen) && (
        <p className="lw-match-note" data-cy="lw-report-not-open">
          {notOpenText(notOpen)} {canSave && leavesOutText(notOpen)}
        </p>
      )}

      {canSave && namesTwoPeople(studyUid) && (
        <p className="lw-match-note" data-relation="different" data-cy="lw-report-refused">
          {refusedText(studyUid, status)}
        </p>
      )}

      <div className="lw-keys-foot" style={{ flexWrap: 'wrap' }}>
        <span className="lw-set-hint" data-cy="leniewer-report-status">
          {canSave ? STATUS_TEXT[status] : NO_REPORTS_HERE}
        </span>
        <Button variant="primary" style={{ marginLeft: 'auto' }} data-cy="leniewer-report-review" onClick={() => commandsManager.run('leniewerReviewReport')}>
          Review and finish
        </Button>
      </div>
    </div>
  );
}
