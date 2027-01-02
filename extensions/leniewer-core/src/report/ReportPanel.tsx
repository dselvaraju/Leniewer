import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { Button } from '../ui';
import { keyImageStore } from '../keyImages/keyImageStore';
import { namesTwoPeople } from '../saving/whoseStudy';
import { keyImageSync } from '../keyImages/keyImageSync';
import { useFindingsChanged } from '../findings/findings';
import { FindingWords } from '../findings/FindingRow';
import { day, dayAndTime } from '../ui/dates';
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

  /** The keyboard is in this panel: nothing is taken away under the reader's hands. */
  const [here, setHere] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setHere(!!panel.current?.contains(document.activeElement));
    if (studyUid) catchUp(studyUid);
  }, [studyUid]);
  // What had the keyboard may go at a press, here or in another window. It goes on in the text, and no key falls through to the images.
  /** Until the key that was pressed comes up: held down, it must not type into the text. */
  const keyIsDown = useRef(false);
  const hadKeys = !!panel.current?.contains(document.activeElement);
  useLayoutEffect(() => {
    if (!hadKeys || panel.current?.contains(document.activeElement)) return;
    const next = panel.current?.querySelector<HTMLElement>('[data-cy=lw-two-texts] h3, [data-cy=leniewer-report-findings]');
    next?.focus();
    keyIsDown.current = true;
    if (next instanceof HTMLTextAreaElement) next.setSelectionRange(next.value.length, next.value.length);
  });

  if (!studyUid) return <div className="lw-keys" data-cy="leniewer-report-panel" />;
  const another = otherReport(studyUid);
  const isTwo = reportStore.texts(studyUid).length > 0;
  /** The choice takes the place of the fields once the reader has left them, or asks for it. */
  const twoTexts = isTwo && !here;
  const status = reportStatus(services, studyUid);
  const { measurements, keyImages, leftOut } = reportContents(services, studyUid);
  const notOpen = notOpenHere(services, studyUid);
  const canSave = keyImageSync.canSave(extensionManager);

  return (
    <div
      ref={panel}
      className="lw-keys"
      data-cy="leniewer-report-panel"
      style={{ overflowY: 'auto' }}
      // While the choice is shown it stays, wherever the keyboard goes.
      onFocus={() => !twoTexts && setHere(true)}
      onKeyDownCapture={e => {
        if (!e.repeat) keyIsDown.current = false;
        else if (keyIsDown.current) e.preventDefault();
      }}
      onBlur={e => document.activeElement !== e.target && !panel.current?.contains(e.relatedTarget) && e.target.isConnected && setHere(false)}
    >
      <DraftNews studyUid={studyUid} />
      {isTwo && here && <TwoTextsSoon onChoose={() => setHere(false)} />}
      {another && !isTwo && (
        <p className="lw-match-note" data-cy="lw-report-other">
          {otherReportText(another, dayAndTime, status)}{' '}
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
          <DraftText key={studyUid} studyUid={studyUid} field="findings" label="Findings" rows={5} placeholder="Describe the findings." />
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
                  onClick={() => commandsManager.run('leniewerShowFinding', { uid: m.uid })}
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
          <DraftText key={`${studyUid} impression`} studyUid={studyUid} field="impression" label="Impression" rows={3} placeholder="Conclusion and recommendation." />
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
