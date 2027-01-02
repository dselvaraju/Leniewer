import { utils } from '@ohif/core';

/** "14 Mar 1968", in the reader's language. */
export const day = (dicomDate?: string): string => (dicomDate ? utils.formatDate(dicomDate, 'DD MMM YYYY') : '');

/** "10:14". */
export const clock = (dicomTime?: string): string => (dicomTime && dicomTime.length >= 4 ? `${dicomTime.slice(0, 2)}:${dicomTime.slice(2, 4)}` : '');

/** "31 Dec 2026 14:05"; without a time the day alone. */
export const dayAndTime = (dicomDate?: string, dicomTime?: string): string => [day(dicomDate), clock(dicomTime)].filter(Boolean).join(' ');
