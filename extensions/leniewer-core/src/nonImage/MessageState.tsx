import React from 'react';
import { utils } from '@ohif/core';
import { Button, Icon, ScanLine } from '../ui';
import type { ItemKind } from './classify';
import type { OpenProblem, ProblemKind } from './data/problem';

const { formatPN, formatDate } = utils;

/** Whose item this is and from which study, on the viewport itself. */
export function Identity({ instance, servicesManager }) {
  const studies = new Set(servicesManager.services.displaySetService.getActiveDisplaySets().map(d => d.StudyInstanceUID));
  const current = new URLSearchParams(window.location.search).get('StudyInstanceUIDs')?.split(',')[0];
  const isPrior = !!current && instance.StudyInstanceUID !== current;
  return (
    <div className="lw-item-id" data-cy="lw-item-identity">
      {studies.size > 1 && (
        <span className="lw-vp-tag" data-prior={isPrior} data-cy="lw-viewport-study-tag">
          {isPrior ? 'Prior' : 'Current'}
        </span>
      )}
      <strong>{formatPN(instance.PatientName) || 'Unknown patient'}</strong>
      <span>ID {instance.PatientID || 'none'}</span>
      {instance.StudyDate && <span>{formatDate(instance.StudyDate)}</span>}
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
      <Icon name="info" size={28} />
      <div className="lw-item-msg-name">{name}</div>
      <div className="lw-item-msg-why">
        {HEADING[problem.kind]}. {problem.message}
      </div>
      <div>{NEXT[problem.kind]}</div>
      {problem.kind === 'failed' && onRetry && (
        <Button variant="secondary" icon="refresh" onClick={onRetry} data-cy="lw-item-retry">
          Retry
        </Button>
      )}
    </div>
  );
}

export function LoadingState({ kind }: { kind: ItemKind | 'image' }) {
  return (
    <div className="lw-item-msg" role="status" data-cy="lw-item-loading">
      <ScanLine label={LOADING[kind]} />
      <div>{LOADING[kind]}</div>
    </div>
  );
}
