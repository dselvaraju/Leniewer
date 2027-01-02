import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { DicomMetadataStore, useSystem } from '@ohif/core';
import { seriesNotLoaded } from '../errors/studyLoad';
import { useFindingsChanged } from '../findings/findings';
import { FindingRow, imageOf, PictureRow } from '../findings/FindingRow';
import { keyImageSync, saveKeyImagesToArchive } from '../keyImages/keyImageSync';
import { ageAndSex, ageAt, ageText } from '../layout/age';
import { focusPanes } from '../layout/focus';
import { openCardOn, useWindowWidth } from '../layout/screen';
import { matchOf, openStudy, openStudyUids } from '../overlays/useStudyRelation';
import { NoAnswer } from '../saving/send';
import { namesTwoPeople } from '../saving/whoseStudy';
import { Button, Dialog, Icon } from '../ui';
import { clock, day } from '../ui/dates';
import { displayName, firstInstances, NO_NAME, uncheckedText } from '../worklist/patientMatch';
import { printReport } from './printReport';
import { reportStore } from './reportStore';
import { catchUp, notOpenHere, otherReport, refusedText, ReportNow, reportNow, reportStatus, sameReport, saveReport, writtenImages } from './reportSync';
import { Press, ReviewNote, reviewNotes } from './reviewNotes';
import { Review, reviewStore } from './reviewStore';
import { leftOutText, NO_REPORTS_HERE, otherReportText, STATUS_TEXT } from './status';

/** A press this soon after the review came, or changed, was not meant for what it shows. */
const TOO_SOON_MS = 400;
const CY: Record<Press, string> = { print: 'leniewer-report-print', save: 'leniewer-report-save', final: 'leniewer-report-final' };
type Said = { text: string; bad?: boolean };
const CHANGED: Said = { text: 'The report changed while you were checking. Look again.', bad: true };
const failed = (error: unknown, what: string): Said => ({
  text:
    error instanceof NoAnswer
      ? `The archive did not confirm it. It may or may not have ${what}. Your text is still on this workstation.`
      : `Not saved: ${(error as Error)?.message ?? 'the archive refused it'}. Your text is still on this workstation.`,
  bad: true,
});
const stop = (e: React.KeyboardEvent) => e.stopPropagation();
const regulatoryLabel = () => (window as any).config?.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use';

/** The last look at a report before it goes out: nothing is saved, finished or printed from anywhere else. */
export function ReportReview({ onWorklist }: { onWorklist?: () => void }) {
  const review = useSyncExternalStore(reviewStore.subscribe, reviewStore.get);
  return review && <OpenReview key={review.studyUid} review={review} onWorklist={onWorklist} />;
}

/** Everything that decides what is said and what is blocked, as it is now. */
function notesNow(services: any, studyUid: string, now: ReportNow, canSave: boolean) {
  const { displaySetService } = services;
  const open = !!openStudy(displaySetService, studyUid);
  const status = reportStatus(services, studyUid);
  const twoPeople = namesTwoPeople(studyUid);
  const notOpen = notOpenHere(services, studyUid);
  const newer = otherReport(studyUid);
  return {
    open,
    status,
    twoPeople,
    notOpen,
    ...reviewNotes({
      open,
      canSave,
      refused: twoPeople ? refusedText(studyUid, status) : undefined,
      twoTexts: reportStore.texts(studyUid).length > 0,
      findings: now.findings,
      impression: now.impression,
      status,
      savedFinal: reportStore.get(studyUid).savedFinal,
      versions: now.versions,
      unchecked: uncheckedText(seriesNotLoaded(studyUid)),
      others: openStudyUids(displaySetService)
        .filter(uid => uid !== studyUid)
        .map(uid => ({
          relation: matchOf(displaySetService, uid).relation,
          date: day(firstInstances(DicomMetadataStore.getStudy(uid)).map(i => i.StudyDate).find(Boolean)),
        })),
      notOpen,
      otherReport: newer && otherReportText(newer, (date, time) => [day(date), clock(time)].filter(Boolean).join(' ')),
      keyImagesNotSaved: keyImageSync.notSaved(studyUid, writtenImages(services, studyUid)),
    }),
  };
}

function Notes({ notes, blocks, children }: { notes: ReviewNote[]; blocks: boolean; children?: (n: ReviewNote) => React.ReactNode }) {
  if (!notes.length) return null;
  return (
    <div className="lw-review-notes" data-blocks={blocks}>
      {notes.map(n => (
        <div key={n.id + n.text} className="lw-review-note" data-cy="lw-review-note" data-note={n.id}>
          <Icon name={blocks ? 'warning' : 'info'} size={17} />
          <div>
            {n.text}
            {n.lines && <ul>{n.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>}
          </div>
          {children?.(n)}
        </div>
      ))}
    </div>
  );
}

function OpenReview({ review, onWorklist }: { review: Review; onWorklist?: () => void }) {
  const { servicesManager, commandsManager, extensionManager } = useSystem() as any;
  const { services } = servicesManager;
  const { studyUid } = review;
  useFindingsChanged(services);
  useSyncExternalStore(reportStore.subscribe, reportStore.getVersion);
  useSyncExternalStore(keyImageSync.subscribe, keyImageSync.getVersion);
  const width = useWindowWidth();

  const canSave = keyImageSync.canSave(extensionManager);
  const now = reportNow(services, studyUid);
  const { open, status, twoPeople, notOpen, notes, blocked } = notesNow(services, studyUid, now, canSave);
  /** What the reader looks at, and all that can be sent. It changes only when that is said. */
  const [shown, setShown] = useState(now);
  const [working, setWorking] = useState<'print' | 'keyImages'>();
  const [said, setSaid] = useState<Said>();
  const [savedNow, setSavedNow] = useState(false);
  const saving = reportStore.saving(studyUid);
  const busy = !!saving || !!working;

  const words = useRef<HTMLDivElement>(null);
  /** Since when the review is as it is now. */
  const since = useRef(Infinity);
  /** Where the keyboard goes when the review closes, if not back. */
  const next = useRef<() => void>(undefined);

  const tooSoon = (e: { timeStamp: number }) => e.timeStamp - since.current < TOO_SOON_MS;

  const start = () => {
    since.current = performance.now();
    const dialog = words.current?.closest('.lw-dialog');
    const button = review.focus && dialog?.querySelector<HTMLElement>(`[data-cy=${CY[review.focus]}]:enabled`);
    (button || dialog?.querySelector<HTMLElement>('.lw-dialog-title'))?.focus();
  };
  // Asked for again while it is open. The first time the dialog calls it itself.
  useEffect(() => void (words.current && start()), [review]); // eslint-disable-line react-hooks/exhaustive-deps

  const look = () => setShown(reportNow(services, studyUid));
  const lookAgain = () => {
    look();
    since.current = performance.now();
    return CHANGED;
  };
  /** A press that was meant, on a report that is still as shown. */
  const press = (run: () => Promise<Said | undefined>) => async (e: React.MouseEvent) => {
    if (busy || e.detail > 1 || tooSoon(e)) return;
    setSavedNow(false);
    setSaid(undefined);
    // The buttons go off, and a second Enter must find none.
    words.current?.focus();
    catchUp(studyUid);
    const latest = reportNow(services, studyUid);
    if (!reportStore.texts(studyUid).length && sameReport(latest, shown) && latest.versions.join() === shown.versions.join()) setSaid(await run());
    else setSaid(lookAgain());
  };
  const save = (final: boolean) =>
    press(async () => {
      try {
        const outcome = await saveReport({ servicesManager, extensionManager }, studyUid, final, shown);
        if (outcome === 'changed') return lookAgain();
        if (outcome) look();
        setSavedNow(!!outcome);
        return undefined;
      } catch (error) {
        return failed(error, 'the report');
      }
    });
  const print = press(async () => {
    setWorking('print');
    try {
      const opened = await printReport({ servicesManager }, studyUid, regulatoryLabel(), () => !!words.current);
      return opened ? { text: 'The print window was opened.' } : undefined;
    } catch {
      return { text: 'Not printed: the page could not be made. Try again.', bad: true };
    } finally {
      setWorking(undefined);
    }
  });
  const saveKeyImages = press(async () => {
    setWorking('keyImages');
    try {
      const saved = await saveKeyImagesToArchive({ extensionManager }, [studyUid]);
      if (!saved) return undefined;
      const left = keyImageSync.notSaved(studyUid);
      if (saved.length && left) return { text: `Key images saved to the archive, but not ${left === 1 ? 'one whose image is' : `${left} whose images are`} not loaded.`, bad: true };
      return saved.length ? { text: 'Key images saved to the archive.' } : { text: 'Not saved: the details of these images are not loaded. Try again when they are.', bad: true };
    } catch (error) {
      return failed(error, 'the key images');
    } finally {
      setWorking(undefined);
    }
  });

  const close = (then?: () => void) => {
    next.current = then;
    reviewStore.close();
  };
  const goTo = (command: string, options: object) =>
    close(() => {
      focusPanes();
      commandsManager.run(command, options);
    });
  const edit = (field: 'findings' | 'impression') => {
    openCardOn('@leniewer/extension-core.panelModule.report');
    close(() => document.querySelector<HTMLElement>(`[data-cy=leniewer-report-${field}]`)?.focus());
  };
  const choose = () => {
    openCardOn('@leniewer/extension-core.panelModule.report');
    close(() => document.querySelector<HTMLElement>('[data-cy=lw-two-texts] h3')?.focus());
  };

  const { tags, measurements, keyImages, leftOut } = shown;
  const study = firstInstances(openStudy(services.displaySetService, studyUid));
  const born = day(tags.PatientBirthDate);
  const age = ageAndSex(ageText(study[0]?.PatientAge) || ageAt(tags.PatientBirthDate, tags.StudyDate), tags.PatientSex ?? '', !!tags.PatientBirthDate);
  const description = study.map(i => i.StudyDescription).find(Boolean);
  const button = (id: Press, label: string, onClick: (e: React.MouseEvent) => void, primary = false) => (
    <Button variant={primary ? 'primary' : 'secondary'} data-cy={CY[id]} disabled={busy || blocked.includes(id)} onClick={onClick}>
      {label}
    </Button>
  );
  const text = (field: 'findings' | 'impression', title: string) => (
    <section>
      <h3>
        {title}
        <Button aria-label={`Edit ${field}`} disabled={!!saving} data-cy={`lw-review-edit-${field}`} onClick={() => edit(field)}>Edit</Button>
      </h3>
      <p className="lw-review-text" data-empty={!shown[field].trim()} data-cy={`lw-review-${field}`}>{shown[field].trim() || 'Nothing written.'}</p>
    </section>
  );

  return (
    <Dialog
      open
      onOpenChange={() => !saving && close()}
      title="Review and finish"
      width={width >= 1600 ? 1120 : width >= 1200 ? 960 : 760}
      className="lw-review"
      data-cy="lw-review"
      onKeyDown={stop}
      onKeyPress={stop}
      // The second half of a double-click on what opened it.
      onPointerDownOutside={e => tooSoon(e.detail.originalEvent) && e.preventDefault()}
      onOpenAutoFocus={e => {
        e.preventDefault();
        start();
      }}
      onCloseAutoFocus={e => {
        if (!next.current) return;
        e.preventDefault();
        next.current();
      }}
    >
      {open && (
        <div className="lw-review-who" data-cy="lw-review-who">
          <div>
            <strong>{displayName(tags.PatientName) || NO_NAME}</strong>
            <span>{tags.PatientID ? <>ID <b>{tags.PatientID}</b></> : <b>No ID</b>}</span>
            <span>{born ? <>Born <b>{born}</b></> : <b>No birth date</b>}</span>
            {age && <span>{age}</span>}
          </div>
          <div>
            {[description, [day(tags.StudyDate), clock(tags.StudyTime)].filter(Boolean).join(', '), tags.AccessionNumber && `Accession ${tags.AccessionNumber}`].filter(Boolean).map(part => (
              <span key={part}>{part}</span>
            ))}
          </div>
        </div>
      )}
      <div className="lw-review-body" data-lw-scroller>
        <Notes blocks notes={notes.filter(n => n.blocks)}>
          {n => n.id === 'twoTexts' && <Button variant="secondary" onClick={choose} data-cy="lw-review-choose">Choose the text</Button>}
        </Notes>
        <Notes blocks={false} notes={notes.filter(n => !n.blocks)}>
          {n =>
            n.id === 'keyImages' && !twoPeople && (
              <Button variant="secondary" disabled={busy} onClick={saveKeyImages} data-cy="lw-review-save-key-images">
                {working === 'keyImages' ? 'Saving…' : 'Save key images'}
              </Button>
            )
          }
        </Notes>
        <div className="lw-review-parts">
          <div>
            {text('findings', 'Findings')}
            {text('impression', 'Impression')}
          </div>
          <div>
            <section>
              <h3>Measurements ({measurements.length})</h3>
              {measurements.map(f => (
                <FindingRow key={f.uid} finding={f} asWritten onPress={() => goTo('jumpToMeasurement', { uid: f.uid })} />
              ))}
            </section>
            <section>
              <h3>Key images ({keyImages.length})</h3>
              {keyImages.map(k => (
                <PictureRow
                  key={`${k.sopInstanceUid}#${k.frameNumber}`}
                  data-cy="lw-review-key-image"
                  label={k.where}
                  image={imageOf({ studyUid, ...k })}
                  onPress={() => goTo('leniewerShowKeyImage', { image: { ...k, frame: k.frameNumber } })}
                />
              ))}
            </section>
            {leftOut.length > 0 && <p className="lw-set-hint" data-cy="lw-review-left-out">Not in this report: {leftOutText(leftOut, day)}.</p>}
          </div>
        </div>
      </div>
      {/* A key held down is not a second press. */}
      <div className="lw-review-foot" onKeyDown={e => e.repeat && e.preventDefault()}>
        <div className="lw-review-say" ref={words} tabIndex={-1}>
          <span role="status" data-bad={!!said?.bad} data-cy="lw-review-status">
            {said?.text ?? (!canSave ? NO_REPORTS_HERE : status === 'final' && !savedNow && notOpen !== 'unknown' ? `${STATUS_TEXT.final} Nothing has changed since.` : STATUS_TEXT[status])}
          </span>
          {canSave && <span className="lw-set-hint">Final means complete. It is not signed.</span>}
        </div>
        <div className="lw-review-acts">
          {status === 'final' && onWorklist && <Button variant="secondary" className="lw-review-back" disabled={busy} onClick={onWorklist} data-cy="lw-review-worklist">Back to the worklist</Button>}
          {button('print', working === 'print' ? 'Preparing…' : 'Print', print, !canSave)}
          {canSave && button('save', saving === 'draft' ? 'Saving…' : 'Save draft', save(false))}
          {canSave && button('final', saving === 'final' ? 'Saving…' : 'Mark final', save(true), true)}
        </div>
      </div>
    </Dialog>
  );
}
