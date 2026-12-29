import React, { useEffect, useState } from 'react';
import { useSystem, useViewportRef } from '@ohif/core';
import { Button, lwVars, PANE_PALETTE } from '../ui';
import { OpenProblem } from './data/problem';
import { EcgView } from './EcgView';
import { Content, disposeContent, markCannotShow, NonImageDisplaySet, openItem } from './item';
import { addToFindings, inFindings, readReport, reportState } from './measurementReports';
import { Identity, LoadingState, MessageState } from './MessageState';
import { PdfView } from './PdfView';
import { VideoView } from './VideoView';

/** Product choice from the brief: after this long without data, say that loading failed. */
const NO_DATA_MS = 30_000;

type State = { phase: 'loading' } | { phase: 'ready'; content: Content } | { phase: 'problem'; problem: OpenProblem };

/** One item from loading to shown or explained. Mounted afresh for every item, so nothing carries over. */
function Item({ ds, managers }: { ds: NonImageDisplaySet; managers: any }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ phase: 'loading' });
  const { name, kind } = ds.leniewerItem;

  const showProblem = (e: unknown) => {
    const problem = e instanceof OpenProblem ? e : new OpenProblem('failed', 'It could not be opened.');
    if (!(e instanceof OpenProblem)) console.warn('Opening a non-image item failed', e);
    if (problem.kind !== 'failed') markCannotShow(ds, problem.message);
    setState({ phase: 'problem', problem });
  };

  useEffect(() => {
    let live = true;
    let content: Content | undefined;
    let timer = 0;
    let arrived = false;
    const abort = new AbortController();
    const settle = (next: () => void) => {
      window.clearTimeout(timer);
      if (live) next();
    };
    const waitForData = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        settle(() => showProblem(new OpenProblem('failed', arrived ? 'The file arrived, but opening it took longer than 30 seconds.' : 'The archive sent nothing for 30 seconds.')));
        live = false;
        abort.abort();
      }, NO_DATA_MS);
    };
    const onArrived = () => {
      arrived = true;
      if (live) waitForData();
    };
    setState({ phase: 'loading' });
    waitForData();
    openItem(ds, managers, { signal: abort.signal, onProgress: () => live && waitForData(), onArrived }).then(
      c => {
        if (!live) return disposeContent(c);
        content = c;
        settle(() => setState({ phase: 'ready', content: c }));
      },
      e => settle(() => showProblem(e))
    );
    return () => {
      live = false;
      window.clearTimeout(timer);
      abort.abort();
      if (content) disposeContent(content);
    };
  }, [ds, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state.phase === 'loading') return <LoadingState kind={kind} />;
  if (state.phase === 'problem') {
    return <MessageState name={name} problem={state.problem} onRetry={() => setAttempt(a => a + 1)} />;
  }
  const { content } = state;
  if (content.kind === 'ecg') return <EcgView name={name} groups={content.groups} />;
  if (content.kind === 'pdf') return <PdfView pdf={content.pdf} bytes={content.bytes} onProblem={showProblem} />;
  return <VideoView url={content.url} duration={content.duration} onProblem={showProblem} />;
}

function NonImageViewport({ displaySets, viewportId, onElementEnabled, managers }) {
  const ds: NonImageDisplaySet = displaySets[0];
  const viewportRef = useViewportRef(viewportId);
  useEffect(() => {
    onElementEnabled?.();
    return () => viewportRef.unregister();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      ref={el => el && viewportRef.register(el)}
      className="lw-item"
      style={lwVars(PANE_PALETTE) as React.CSSProperties}
      data-viewport-id={viewportId}
      data-cy="lw-item-viewport"
    >
      <Identity instance={ds.instance} servicesManager={managers.servicesManager} />
      <Item key={ds.displaySetInstanceUID} ds={ds} managers={managers} />
    </div>
  );
}

/**
 * A report of measurements on the images it was measured on. Mounted afresh for
 * every report, once it has been read: the engine's view kept the lines and
 * values of the one before, one that was read slowly could come back over the
 * next, and one without its images stayed empty and said nothing.
 */
function MeasurementReport({ Component, ds, servicesManager, ...props }: any) {
  const { displaySetService, measurementService, uiNotificationService } = servicesManager.services;
  const { commandsManager } = useSystem();
  const [state, setState] = useState<'reading' | 'ready' | OpenProblem>('reading');
  const [notes, setNotes] = useState<string[]>([]);
  const [canAdd, setCanAdd] = useState(false);
  const [isAdded, setIsAdded] = useState(() => inFindings(ds, measurementService));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    const check = () => {
      if (!live) return;
      const report = reportState(ds, displaySetService);
      setNotes(report.notes);
      setCanAdd(report.canAdd);
      if (report.shown) setState('ready');
      else if (report.empty) setState(new OpenProblem('unsupported', 'It has no measurements that can be shown on images.'));
      else setState(new OpenProblem('failed', 'The images it was measured on are not open.', 'Open the study that has them, then try again.'));
    };
    readReport(ds).then(check, e => {
      console.warn('Reading a measurement report failed', e);
      if (live) setState(new OpenProblem('failed', 'The report could not be read.'));
    });
    // The images may belong to a study that is still being opened; the engine looks for them in the same event.
    const { unsubscribe } = displaySetService.subscribe(displaySetService.EVENTS.DISPLAY_SETS_ADDED, () => queueMicrotask(() => ds.isLoaded && check()));
    return () => {
      live = false;
      unsubscribe();
    };
  }, [attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const update = () => setIsAdded(inFindings(ds, measurementService));
    const E = measurementService.EVENTS;
    const subs = [E.MEASUREMENT_REMOVED, E.MEASUREMENTS_CLEARED, E.RAW_MEASUREMENT_ADDED].map(ev => measurementService.subscribe(ev, () => queueMicrotask(update)));
    return () => subs.forEach(s => s.unsubscribe());
  }, [ds, measurementService]);
  const add = () => {
    let count = 0;
    try {
      count = addToFindings(ds, { servicesManager, commandsManager });
    } catch (e) {
      console.warn('Adding a report to Findings failed', e);
    }
    setIsAdded(inFindings(ds, measurementService));
    if (!count) uiNotificationService.show({ title: 'Findings', message: 'None of this report’s measurements could be added to Findings.', type: 'warning', duration: 6000 });
  };
  if (state === 'ready') {
    return (
      <div className="lw-item" style={lwVars(PANE_PALETTE) as React.CSSProperties} data-cy="lw-measurement-report">
        {(notes.length > 0 || canAdd) && (
          <div className="lw-item-id lw-report-bar" data-cy="lw-report-bar">
            <div role="status" data-cy="lw-report-note">
              {notes.join(' ')}
            </div>
            {canAdd && (
              <Button variant="secondary" icon={isAdded ? 'check' : 'findings'} disabled={isAdded} onClick={add} data-cy="lw-report-add">
                {isAdded ? 'In Findings' : 'Add to Findings'}
              </Button>
            )}
          </div>
        )}
        <div className="min-h-0 flex-1">
          <Component {...props} servicesManager={servicesManager} />
        </div>
      </div>
    );
  }
  const retry = () => {
    setState('reading');
    setAttempt(a => a + 1);
  };
  const name = ds.SeriesDescription || 'Measurement report';
  return (
    <div className="lw-item" style={lwVars(PANE_PALETTE) as React.CSSProperties} data-cy="lw-report-waiting">
      <Identity instance={ds.instances?.[0] ?? ds.instance} servicesManager={servicesManager} />
      {state === 'reading' ? <LoadingState kind="other" name={name} /> : <MessageState name={name} problem={state} onRetry={retry} />}
    </div>
  );
}

const withIdentity = new WeakMap<object, React.ComponentType<any>>();

/** The engine's own view of a report in text shows no patient; it gets the strip that every other item has. The same wrapper each time, so that nothing is mounted anew. */
export function identifiedReport(Component: any, servicesManager: any): React.ComponentType<any> {
  if (!withIdentity.has(Component)) {
    withIdentity.set(Component, (props: any) => {
      const [ds] = props.displaySets;
      // A report of measurements is shown on its images, which carry the corner text.
      if (!ds) return <Component {...props} />;
      if (ds.isImagingMeasurementReport) return <MeasurementReport key={ds.displaySetInstanceUID} {...props} Component={Component} ds={ds} servicesManager={servicesManager} />;
      return (
        <div className="lw-item" style={lwVars(PANE_PALETTE) as React.CSSProperties} data-cy="lw-text-report">
          <Identity instance={ds.instances?.[0] ?? ds.instance} servicesManager={servicesManager} />
          <div className="min-h-0 flex-1">
            <Component {...props} />
          </div>
        </div>
      );
    });
  }
  return withIdentity.get(Component)!;
}

export function getViewportModule(managers: any) {
  return [
    {
      name: 'nonImage',
      component: (props: any) => <NonImageViewport {...props} managers={managers} />,
      isReferenceViewable: () => false,
    },
  ];
}
