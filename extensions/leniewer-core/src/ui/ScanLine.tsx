import React from 'react';

/**
 * The scan line: Leniewer's loading signature. A 2 px line that fills with
 * progress, or sweeps like a detector row when progress is unknown. It replaces
 * every spinner in the product.
 */
export function ScanLine({
  progress,
  tone = 'accent',
  className,
  label,
}: {
  /** 0–100; leave out when unknown. */
  progress?: number | null;
  tone?: 'accent' | 'prior';
  className?: string;
  label?: string;
}) {
  const known = typeof progress === 'number' && Number.isFinite(progress);
  const pct = known ? Math.max(0, Math.min(100, progress as number)) : undefined;
  return (
    <div
      className={['lw-scan', known ? '' : 'lw-scan--sweep', tone === 'prior' ? 'lw-scan--prior' : '', className]
        .filter(Boolean)
        .join(' ')}
      role="progressbar"
      aria-label={label ?? 'Loading'}
      aria-valuemin={known ? 0 : undefined}
      aria-valuemax={known ? 100 : undefined}
      aria-valuenow={known ? Math.round(pct) : undefined}
      data-cy="lw-scan-line"
    >
      <span style={known ? { width: `${pct}%` } : undefined} />
    </div>
  );
}

/** The Leniewer mark: a frame, an L, and the scan line through it. */
export function LeniewerMark({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true" className={className}>
      <rect x="1.5" y="1.5" width="19" height="19" rx="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 6v10h8" fill="none" stroke="currentColor" strokeWidth="1.75" />
      <path d="M4 11h14" stroke="var(--lw-accent)" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Full-panel loading state (replaces the engine's loading indicator through the
 * 'ui.loadingIndicatorProgress' customization). Same props as the engine's.
 */
export function LoadingScreen({
  className,
  textBlock,
  progress,
}: {
  className?: string;
  textBlock?: React.ReactNode;
  progress?: number | null;
}) {
  // The engine passes layout classes meant for its own component; keep only
  // sizing hints so ours fills the same box.
  const inline = typeof className === 'string' && className.includes('!relative');
  return (
    <div className={['lw-loading', inline ? 'lw-loading--inline' : ''].join(' ')} data-cy="lw-loading">
      <LeniewerMark size={32} className="lw-loading-mark" />
      <ScanLine progress={progress} />
      {textBlock && <div>{textBlock}</div>}
    </div>
  );
}

/** Replaces 'ui.loadingIndicatorTotalPercent' (segmentations and other counted loads). */
export function LoadingCount({
  className,
  totalNumbers,
  percentComplete,
  loadingText = 'Loading',
  targetText = 'items',
}: {
  className?: string;
  totalNumbers: number | null;
  percentComplete: number | null;
  loadingText?: string;
  targetText?: string;
}) {
  let text: string;
  if (!totalNumbers && percentComplete === null) text = loadingText;
  else if (!totalNumbers) text = `${percentComplete}%`;
  else text = `${Math.floor(((percentComplete ?? 0) * totalNumbers) / 100)} / ${totalNumbers} ${targetText}`;
  return (
    <LoadingScreen
      className={className}
      progress={percentComplete}
      textBlock={<span className="lw-mono">{text}</span>}
    />
  );
}
