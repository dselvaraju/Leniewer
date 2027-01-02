import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { Button } from '../ui';
import { keyImageStore } from '../keyImages/keyImageStore';
import { namesTwoPeople } from '../saving/whoseStudy';
import { keyImageSync } from '../keyImages/keyImageSync';
import { useFindingsChanged } from '../findings/findings';
import { FindingWords } from '../findings/FindingRow';
import { clock, day } from '../ui/dates';
import { reportContents } from './collect';
import { DraftNews, DraftText, TwoTexts, TwoTextsSoon } from './DraftText';
import { reportStore } from './reportStore';
import { catchUp, notOpenHere, otherReport, refusedText, reportStatus, showOtherReport } from './reportSync';
import { leavesOutText, leftOutText, NO_REPORTS_HERE, notOpenText, otherReportText, STATUS_TEXT } from './status';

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

  /** The caret is in a field. */
  const [typing, setTyping] = useState(false);
  const left = useRef(0);
  useEffect(() => {
    setTyping(false);
    if (studyUid) catchUp(studyUid);
    return () => window.clearTimeout(left.current);
  }, [studyUid]);
  const fields = {
    onFocus: () => {
      window.clearTimeout(left.current);
      setTyping(true);
    },
    onBlur: (e: React.FocusEvent) => {
      // Another window in front, not another place in this one.
      if (document.activeElement === e.target) return;
      // After the press that took the caret away, which must not find the buttons moved.
      left.current = window.setTimeout(() => setTyping(false), 250);
    },
  };

  if (!studyUid) return <div className="lw-keys" data-cy="leniewer-report-panel" />;
  const another = otherReport(studyUid);
  const isTwo = reportStore.texts(studyUid).length > 0;
  /** The choice takes the place of the fields once the reader has left them. */
  const twoTexts = isTwo && !typing;
  const chooseNow = () => {
    window.clearTimeout(left.current);
    setTyping(false);
    window.setTimeout(() => document.querySelector<HTMLElement>('[data-cy=lw-two-texts] h3')?.focus());
  };
  const status = reportStatus(services, studyUid);
  const { measurements, keyImages, leftOut } = reportContents(services, studyUid);
  const notOpen = notOpenHere(services, studyUid);
  const canSave = keyImageSync.canSave(extensionManager);

  return (
    <div className="lw-keys" data-cy="leniewer-report-panel" style={{ overflowY: 'auto' }}>
      <DraftNews studyUid={studyUid} />
      {isTwo && typing && <TwoTextsSoon onChoose={chooseNow} />}
      {another && !isTwo && (
        <p className="lw-match-note" data-cy="lw-report-other">
          {otherReportText(another, (date, time) => [day(date), clock(time)].filter(Boolean).join(' '))}{' '}
          <Button onClick={() => showOtherReport(studyUid)} data-cy="lw-report-show-other">Show it</Button>
        </p>
      )}
      {twoTexts ? (
        <TwoTexts studyUid={studyUid} />
      ) : (
        <>
          <div className="lw-keys-head">
            <span className="lw-keys-title">Findings</span>
          </div>
          <div {...fields}>
            <DraftText key={studyUid} studyUid={studyUid} field="findings" label="Findings" rows={5} placeholder="Describe the findings." />
          </div>
        </>
      )}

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

      {!twoTexts && (
        <>
          <div className="lw-keys-head" style={{ marginTop: 12 }}>
            <span className="lw-keys-title">Impression</span>
          </div>
          <div {...fields}>
            <DraftText key={`${studyUid} impression`} studyUid={studyUid} field="impression" label="Impression" rows={3} placeholder="Conclusion and recommendation." />
          </div>
        </>
      )}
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
          {isTwo ? 'Choose the text first.' : canSave ? STATUS_TEXT[status] : NO_REPORTS_HERE}
        </span>
        <Button variant="primary" style={{ marginLeft: 'auto' }} data-cy="leniewer-report-review" onClick={() => commandsManager.run('leniewerReviewReport')}>
          Review and finish
        </Button>
      </div>
    </div>
  );
}
