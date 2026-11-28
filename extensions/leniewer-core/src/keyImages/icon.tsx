import React from 'react';

/** Star outline, drawn to match the 24px stroke icons of the ribbon. */
export const keyImageIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" {...props}>
    <path
      d="M12 3.8l2.45 5 5.5.8-3.98 3.88.94 5.47L12 16.36l-4.91 2.59.94-5.47L4.05 9.6l5.5-.8L12 3.8z"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);
