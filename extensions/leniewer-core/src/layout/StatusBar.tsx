import React, { useEffect, useState } from 'react';
import { getPerfSnapshot, PerfSnapshot } from '../perf/perfTelemetry';

/**
 * Bottom status bar: data source, load progress and timings, and the
 * regulatory label. The label must stay until a clearance is granted.
 */
export function StatusBar({ dataSourceName, regulatoryLabel }: { dataSourceName: string; regulatoryLabel: string }) {
  const [perf, setPerf] = useState<PerfSnapshot>(getPerfSnapshot());

  useEffect(() => {
    const id = window.setInterval(() => setPerf(getPerfSnapshot()), 500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="bg-card border-border text-muted-foreground flex h-6 items-center gap-4 border-t px-3 text-[11px]" data-cy="leniewer-status-bar">
      <span>
        <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-[var(--lw-ok)] align-middle" />
        {dataSourceName}
      </span>
      <span>
        <span className="lw-mono">{perf.imagesLoaded}</span> images loaded
      </span>
      {perf.firstImageMs !== null && (
        <span>
          First image <span className="lw-mono">{perf.firstImageMs} ms</span>
        </span>
      )}
      <span className="ml-auto text-[var(--lw-warning)]" data-cy="leniewer-regulatory-label">{regulatoryLabel}</span>
    </div>
  );
}
