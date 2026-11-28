import React from 'react';
import { LeniewerMark } from '../ui/ScanLine';

/** Leniewer wordmark: the mark (frame, L, scan line) and the name in sentence case. */
export function LeniewerLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="text-foreground flex select-none items-center gap-2" aria-label="Leniewer" data-cy="leniewer-logo">
      <LeniewerMark size={22} />
      {!compact && <span className="text-[15px] font-semibold">Leniewer</span>}
    </div>
  );
}

/** For appConfig.whiteLabeling.createLogoComponentFn (worklist header). */
export function createLeniewerLogo() {
  return <LeniewerLogo />;
}
