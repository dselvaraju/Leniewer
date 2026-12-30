import React from 'react';
import { StudyTag } from '../overlays/studyTag';
import { displayName, NO_NAME } from '../worklist/patientMatch';
import { Button, Icon, ScanLine } from '../ui';
import { day } from '../ui/dates';
import type { ItemKind } from './classify';
import type { OpenProblem, ProblemKind } from './data/problem';

/** Whose item this is and from which study, on the viewport itself. */
export function Identity({ instance, servicesManager }) {
  return (
    <div className="lw-item-id" data-cy="lw-item-identity">
      <StudyTag instance={instance} servicesManager={servicesManager} />
      <strong>{displayName(instance.PatientName) || NO_NAME}</strong>
      <span>{instance.PatientID ? `ID ${instance.PatientID}` : 'No ID'}</span>
      {instance.StudyDate && <span>{day(instance.StudyDate)}</span>}
      <span>{instance.SeriesDescription}</span>
    </div>
  );
}

/** The words for an item that is loading or cannot be shown. Arrangement only; styles are in componentCss. */
const HEADING: Record<ProblemKind, string> = {
  unsupported: 'Not supported',
  failed: 'Could not be loaded',
  damaged: 'Damaged or incomplete',
};

const NEXT: Record<ProblemKind, string> = {
  unsupported: 'Open it in the system that made it, or ask your imaging support team.',
  failed: 'Try again. If it keeps failing, ask your imaging support team to check the archive.',
  damaged: 'Ask for it to be sent to the archive again.',
};

const LOADING: Record<ItemKind | 'image', string> = {
  image: 'Loading image',
  ecg: 'Loading ECG',
  pdf: 'Loading document',
  video: 'Loading video',
  other: 'Loading',
};

export function MessageState({ name, problem, onRetry }: { name: string; problem: OpenProblem; onRetry?: () => void }) {
  return (
    <div className="lw-item-msg" role="alert" data-cy="lw-item-message" data-kind={problem.kind}>
      <Icon name={problem.kind === 'unsupported' ? 'info' : 'image-off'} size={26} />
      <div className="lw-item-msg-name">{name}</div>
      <div className="lw-item-msg-why">
        {HEADING[problem.kind]}. {problem.message}
      </div>
      <div>{problem.next ?? NEXT[problem.kind]}</div>
      {problem.kind === 'failed' && onRetry && (
        <Button variant="secondary" icon="refresh" onClick={onRetry} data-cy="lw-item-retry">
          Retry
        </Button>
      )}
    </div>
  );
}

export function LoadingState({ kind, name }: { kind: ItemKind | 'image'; name?: string }) {
  return (
    <div className="lw-item-msg" role="status" data-cy="lw-item-loading">
      <ScanLine label={LOADING[kind]} />
      <div className="lw-item-msg-name">{kind === 'image' && name ? `Loading ${name}` : LOADING[kind]}</div>
      {kind !== 'image' && name && <div>{name}</div>}
    </div>
  );
}
