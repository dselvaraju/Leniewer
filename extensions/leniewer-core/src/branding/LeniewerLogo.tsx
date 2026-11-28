import React from 'react';

/** Leniewer wordmark: a stylised slice stack plus the product name. */
export function LeniewerLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex select-none items-center gap-2" aria-label="Leniewer">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="hsl(var(--primary))" strokeWidth="1.6" />
        <rect x="7" y="7" width="14" height="14" rx="2" fill="hsl(var(--primary) / 0.18)" stroke="hsl(var(--primary))" strokeWidth="1.6" />
      </svg>
      {!compact && (
        <span className="text-foreground text-[15px] font-semibold tracking-[0.08em]">LENIEWER</span>
      )}
    </div>
  );
}

/** For appConfig.whiteLabeling.createLogoComponentFn (worklist header). */
export function createLeniewerLogo() {
  return <LeniewerLogo />;
}
