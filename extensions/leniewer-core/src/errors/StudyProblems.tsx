import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppConfig } from '@state';
import { LeniewerLogo } from '../branding/LeniewerLogo';
import { Button, Icon } from '../ui';
import { retryStudy, studyOutcome, useStudyLoads } from './studyLoad';

/** After this long without an answer the reader is told, as for a single item. */
const SLOW_MS = 30_000;
/** The first picture follows the last answer by a moment; not a problem yet. */
const GRACE_MS = 1_500;

export type OpenState = 'opening' | 'open' | 'slow' | 'failed' | 'empty';

/** Where opening the studies in the address has got to. `loading` until a picture layout is up. */
export function useOpenState(loading: boolean): OpenState {
  const loads = useStudyLoads();
  const { key } = useLocation();
  const outcomes = studiesAsked().map(uid => studyOutcome(loads.get(uid)));
  const settled = outcomes.length > 0 && !outcomes.includes('waiting');
  const [late, setLate] = useState(false);
  useEffect(() => {
    setLate(false);
    if (!loading) return undefined;
    const timer = window.setTimeout(() => setLate(true), settled ? GRACE_MS : SLOW_MS);
    return () => window.clearTimeout(timer);
  }, [loading, settled, key]);
  if (!loading) return 'open';
  if (!late) return 'opening';
  if (!settled) return 'slow';
  return outcomes.some(o => o !== 'done') ? 'failed' : 'empty';
}

const studiesAsked = () =>
  (new URLSearchParams(window.location.search).get('StudyInstanceUIDs') ?? '').split(',').filter(Boolean);

const WORDS: Record<'slow' | 'failed' | 'empty', [string, string]> = {
  slow: ['The archive has not answered yet', 'Leniewer is still waiting for the study. You can keep waiting or try again.'],
  failed: [
    'The study could not be loaded',
    'The archive did not send the study. Try again. If it keeps failing, ask your imaging support team to check the archive.',
  ],
  empty: ['No images in this study', 'The archive holds no images for this study that Leniewer can show.'],
};

/** Over the workspace, in place of a loading state that would never end. */
export function StudyProblem({ state, onWorklist }: { state: OpenState; onWorklist?: () => void }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  if (state === 'open' || state === 'opening') return null;
  const [title, text] = WORDS[state];
  // Nothing is open yet, so starting over loses nothing.
  return (
    <Problem title={title} text={text} kind={state} onRetry={() => navigate({ pathname, search }, { replace: true })} onWorklist={onWorklist} />
  );
}

export function Problem({ title, text, kind, onRetry, onWorklist }: { title: string; text: string; kind: string; onRetry?: () => void; onWorklist?: () => void }) {
  return (
    <div className="lw-study-problem" role="alert" data-cy="lw-study-problem" data-kind={kind}>
      <Icon name="info" size={28} />
      <h1>{title}</h1>
      <p>{text}</p>
      <div>
        {onRetry && (
          <Button variant="primary" icon="refresh" onClick={onRetry} data-cy="lw-study-retry">
            Retry
          </Button>
        )}
        {onWorklist && (
          <Button variant="secondary" onClick={onWorklist}>
            Worklist
          </Button>
        )}
      </div>
    </div>
  );
}

/** Some of what was asked for is open and some never came: said for as long as that is so. */
export function MissingStudies({ extensionManager }: { extensionManager: any }) {
  const loads = useStudyLoads();
  const missing = studiesAsked()
    .map((uid, i, all) => ({ uid, load: loads.get(uid), name: i ? 'prior' : 'current', only: all.length === 1 }))
    .filter(({ load }) => ['failed', 'incomplete'].includes(studyOutcome(load)));
  const shown = missing.length > 0;
  // The viewports below give up or take back the space of this line.
  useEffect(() => void window.dispatchEvent(new Event('resize')), [shown]);
  if (!shown) return null;
  const say = ({ load, name, only }: (typeof missing)[number]) => {
    const study = only ? 'this study' : `the ${name} study`;
    if (studyOutcome(load) === 'incomplete') {
      const n = load!.failedSeries.length;
      return `${n} series of ${study} could not be loaded and ${n === 1 ? 'is' : 'are'} not shown.`;
    }
    return `${study[0].toUpperCase()}${study.slice(1)} could not be loaded and is not shown.`;
  };
  return (
    <div className="lw-study-missing" role="alert" data-cy="lw-study-missing">
      <span>{missing.map(say).join(' ')}</span>
      <Button
        variant="secondary"
        icon="refresh"
        data-cy="lw-study-missing-retry"
        onClick={() => missing.forEach(m => retryStudy(extensionManager.getActiveDataSource()[0], m.uid))}
      >
        Retry
      </Button>
    </div>
  );
}

/** Where the engine goes when the archive does not confirm that a study exists. */
export function StudyNotFoundPage() {
  const navigate = useNavigate();
  const [appConfig] = useAppConfig();
  const cameFromStudy = (window.history.state?.idx ?? 0) > 0;
  return (
    <div className="bg-background text-foreground relative flex h-screen flex-col">
      <header className="bg-card border-border flex h-12 shrink-0 items-center border-b px-3">
        <LeniewerLogo />
        <span className="ml-auto text-[11px] text-[var(--lw-warning)]">
          {appConfig.leniewer?.regulatoryLabel ?? 'Not cleared for diagnostic use'}
        </span>
      </header>
      <div className="relative flex-1">
        <Problem
          kind="failed"
          title="The study could not be opened"
          text="The archive did not answer, or it does not hold a study that was asked for."
          onRetry={cameFromStudy ? () => navigate(-1) : undefined}
          onWorklist={() => navigate('/')}
        />
      </div>
    </div>
  );
}
