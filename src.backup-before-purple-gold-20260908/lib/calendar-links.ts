// Business Directory Phase 2.3 task 4 — "optional MVP" calendar
// integration. Google's own "render" URL and a plain `.ics` file both
// need no backend/OAuth/API key at all (unlike the real Google/Outlook
// Calendar *APIs*, which do) — a `.ics` download also covers Outlook,
// Apple Calendar, and everything else that reads the standard format,
// rather than hand-rolling a second web-link scheme just for Outlook.
// Pure, client-safe functions — no server import here.
export type CalendarEventInput = {
  title: string;
  description: string;
  location: string;
  start: Date;
  end: Date;
};

// Both Google's `dates` param and ICS's `DTSTART`/`DTEND` use the same
// "basic" UTC datetime format (no dashes/colons/milliseconds).
function toCompactUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

export function buildGoogleCalendarUrl(event: CalendarEventInput): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    details: event.description,
    location: event.location,
    dates: `${toCompactUtc(event.start)}/${toCompactUtc(event.end)}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(text: string): string {
  return text.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
}

// A real ICS VCALENDAR/VEVENT block — works with Outlook, Apple
// Calendar, and any other client that reads the standard format.
export function buildIcsContent(event: CalendarEventInput, uid: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Abu Dhabi Malayalees//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toCompactUtc(new Date())}`,
    `DTSTART:${toCompactUtc(event.start)}`,
    `DTEND:${toCompactUtc(event.end)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    `LOCATION:${escapeIcsText(event.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}
