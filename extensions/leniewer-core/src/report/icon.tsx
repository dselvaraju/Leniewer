import React from 'react';

/** Report page with text lines, drawn to match the 24px stroke icons of the ribbon. */
export const reportIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
    <path d="M6.5 3.5h8l3 3v14h-11z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    <path d="M14.5 3.5v3h3M9 11h6M9 14h6M9 17h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);
