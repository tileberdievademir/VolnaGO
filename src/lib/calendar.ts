export interface CalendarEventInput {
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  location: string;
  meetingPoint?: string;
  url: string;
}

const BISHKEK_TZ = 'Asia/Bishkek';

/**
 * Formats an ISO timestamp into YYYYMMDDTHHMMSS in Asia/Bishkek timezone (UTC+6, no DST).
 * Never drifts regardless of the user's browser timezone.
 */
export function formatBishkekCalendarDate(iso: string): string {
  const date = new Date(iso);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BISHKEK_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}${get('month')}${get('day')}T${hour}${get('minute')}${get('second')}`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildIcsContent(ev: CalendarEventInput): string {
  const startLocal = formatBishkekCalendarDate(ev.startAt);
  const endLocal = formatBishkekCalendarDate(ev.endAt);
  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const fullLocation = ev.meetingPoint ? `${ev.location} (${ev.meetingPoint})` : ev.location;
  const fullDesc = `${ev.description}\n\nСтраница мероприятия: ${ev.url}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VolunGo//Volunteering Platform//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Bishkek',
    'X-LIC-LOCATION:Asia/Bishkek',
    'BEGIN:STANDARD',
    'TZOFFSETFROM:+0600',
    'TZOFFSETTO:+0600',
    'TZNAME:+06',
    'DTSTART:19700101T000000',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:volungo-${startLocal}-${Math.random().toString(36).slice(2, 9)}@volungo.kg`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Asia/Bishkek:${startLocal}`,
    `DTEND;TZID=Asia/Bishkek:${endLocal}`,
    `SUMMARY:${escapeIcsText(ev.title)}`,
    `DESCRIPTION:${escapeIcsText(fullDesc)}`,
    `LOCATION:${escapeIcsText(fullLocation)}`,
    `URL:${ev.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadEventIcs(ev: CalendarEventInput, slug: string): void {
  const content = buildIcsContent(ev);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `volungo-${slug || 'event'}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

export function buildGoogleCalendarUrl(ev: CalendarEventInput): string {
  const startLocal = formatBishkekCalendarDate(ev.startAt);
  const endLocal = formatBishkekCalendarDate(ev.endAt);
  const fullLocation = ev.meetingPoint ? `${ev.location} — ${ev.meetingPoint}` : ev.location;
  const details = `${ev.description}\n\nСтраница мероприятия VolunGo: ${ev.url}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${startLocal}/${endLocal}`,
    ctz: BISHKEK_TZ,
    details,
    location: fullLocation,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
