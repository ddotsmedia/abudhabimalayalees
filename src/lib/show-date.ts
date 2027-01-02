const TZ = { timeZone: 'Asia/Dubai' } as const;
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...TZ });
const DAY_TIME = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', ...TZ });
/** 25 Dec 2026, in Abu Dhabi time. The same for every reader, so 5 April is never read as 4 May. */
export const showDate = (d: Date) => (Number.isNaN(d.getTime()) ? '' : DAY.format(d));
export const showDateTime = (d: Date) => (Number.isNaN(d.getTime()) ? '' : DAY_TIME.format(d));
