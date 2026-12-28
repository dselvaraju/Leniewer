import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { useSystem } from '@ohif/core';
import { Button, Tip } from '../ui';
import { keyImageStore } from '../keyImages/keyImageStore';
import { useOpenStudies } from '../overlays/useStudyRelation';
import { namesTwoPeople } from '../saving/whoseStudy';
import { keyImageSync } from '../keyImages/keyImageSync';
import { collectFindings, collectKeyImages } from './collect';
import { reportStore } from './reportStore';
import { storedReportName } from './reportSync';

/**
 * Right panel "Report": findings and impression for the current study, with
 * its measurements and key images listed live. Saves to the archive as a DICOM
 * SR (preliminary or final) and prints (or saves as PDF).
 */
const STATUS: Record<string, string> = {
  empty: '',
  draft: 'Draft on this workstation. Not saved to the archive.',
  changed: 'Changed since the last save.',
  saved: 'Saved to the archive as preliminary.',
  // Leniewer has no signing yet: a final report is complete but unverified.
  final: 'Saved to the archive as final (not signed).',
};


/** Why the report of a study that names two people is not saved, and what of one that already was. */
function refusedText(studyUid: string): string {
  const { savedSrUid } = reportStore.get(studyUid);
  if (!savedSrUid) return 'More than one patient in this study: this report cannot be saved to the archive. The draft stays on this workstation.';
  const name = storedReportName(studyUid);
  const changed = reportStore.status(studyUid) === 'changed' ? ' Your changes cannot be saved to the archive and stay on this workstation.' : '';
  return `More than one patient in this study. The saved report is in the archive under ${name ? `the name ${name}` : 'one of their names'} and needs checking.${changed}`;
}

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

export function ReportPanel() {
  const { servicesManager, commandsManager, extensionManager } = useSystem();
  const { measurementService, displaySetService } = servicesManager.services;
  useOpenStudies(displaySetService);
  const studyUid = useReportStudy();
  useSyncExternalStore(reportStore.subscribe, reportStore.getVersion);
  useSyncExternalStore(keyImageStore.subscribe, keyImageStore.getVersion);
  const [, refresh] = useState(0);
  const [busy, setBusy] = useState<'' | 'save' | 'final' | 'print'>('');

  // Measurements change as the reader draws.
  useEffect(() => {
    const events = measurementService.EVENTS;
    const subs = [events.MEASUREMENT_ADDED, events.MEASUREMENT_UPDATED, events.MEASUREMENT_REMOVED, events.MEASUREMENTS_CLEARED]
      .filter(Boolean)
      .map(e => measurementService.subscribe(e, () => refresh(n => n + 1)));
    return () => subs.forEach(s => s.unsubscribe());
  }, [measurementService]);

  if (!studyUid) return <div className="lw-keys" data-cy="leniewer-report-panel" />;
  const report = reportStore.get(studyUid);
  const status = reportStore.status(studyUid);
  const measurements = collectFindings(measurementService, studyUid);
  const keyImages = collectKeyImages(studyUid);
  const canSave = keyImageSync.canSave(extensionManager);
  const run = async (what: 'save' | 'final' | 'print', command: string, options = {}) => {
    setBusy(what);
    try {
      await commandsManager.run(command, options);
    } finally {
      setBusy('');
    }
  };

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
                  <span className="lw-finding-text">
                    <span className="lw-finding-label">{m.label ? `${m.label} · ${m.kind}` : m.kind}</span>
                    <span className="lw-finding-where lw-mono">{m.where}</span>
                  </span>
                  <span className="lw-finding-value lw-mono">{m.value}</span>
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

      {/* Above the buttons, where notices do not cover it. */}
      {canSave && namesTwoPeople(studyUid) && (
        <p className="lw-match-note" data-relation="different" data-cy="lw-report-refused">
          {refusedText(studyUid)}
        </p>
      )}

      <div className="lw-keys-foot" style={{ flexWrap: 'wrap' }}>
        <span className="lw-set-hint" data-cy="leniewer-report-status">
          {canSave ? STATUS[status] : 'Kept on this workstation. This archive does not accept reports.'}
        </span>
        <span style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
          <Tip content="Print, or save as PDF">
            <Button
              data-cy="leniewer-report-print"
              disabled={!!busy}
              onClick={() => run('print', 'leniewerPrintReport')}
            >
              {busy === 'print' ? 'Preparing…' : 'Print'}
            </Button>
          </Tip>
          {canSave && (
            <>
              <Button
                variant="secondary"
                data-cy="leniewer-report-save"
                disabled={!!busy || status === 'empty'}
                onClick={() => run('save', 'leniewerSaveReport', { final: false })}
              >
                {busy === 'save' ? 'Saving…' : 'Save draft'}
              </Button>
              <Button
                variant="primary"
                data-cy="leniewer-report-final"
                disabled={!!busy || status === 'empty' || status === 'final'}
                onClick={() => run('final', 'leniewerSaveReport', { final: true })}
              >
                {busy === 'final' ? 'Saving…' : 'Mark final'}
              </Button>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
