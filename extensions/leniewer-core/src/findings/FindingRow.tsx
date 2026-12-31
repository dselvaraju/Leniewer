import React from 'react';

/** What a finding is called, its values as drawn on the image, and where it is. */
export function FindingWords({ label, values, where }: { label: string; values: string[]; where?: string }) {
  return (
    <span className="lw-finding-text">
      <span className="lw-finding-label">{label}</span>
      {values.length > 0 && (
        <span className="lw-finding-values" data-cy="lw-finding-values" data-many={values.length > 2}>
          {values.map(v => (
            <span key={v}>{v}</span>
          ))}
        </span>
      )}
      {where && <span className="lw-finding-where">{where}</span>}
    </span>
  );
}
