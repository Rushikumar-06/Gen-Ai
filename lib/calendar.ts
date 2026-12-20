type CalendarEvent = {
  id: string;
  title: string;
  description: string;
  venue: string;
  startAt: Date;
  endAt: Date | null;
  updatedAt: Date;
};

const stamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");

const escape = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

function fold(line: string) {
  const parts: string[] = [];
  let part = "";
  let bytes = 0;
  for (const char of line) {
    const size = new TextEncoder().encode(char).length;
    if (bytes + size > 73) {
      parts.push(part);
      part = "";
      bytes = 0;
    }
    part += char;
    bytes += size;
  }
  return [...parts, part].join("\r\n ");
}

export function calendarFile(event: CalendarEvent, url: string) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GenAI Club//Events//EN",
    "BEGIN:VEVENT",
    `UID:${event.id}@${new URL(url).hostname}`,
    `DTSTAMP:${stamp(event.updatedAt)}`,
    `DTSTART:${stamp(event.startAt)}`,
    ...(event.endAt ? [`DTEND:${stamp(event.endAt)}`] : []),
    `SUMMARY:${escape(event.title)}`,
    `DESCRIPTION:${escape(event.description)}`,
    `LOCATION:${escape(event.venue)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}

export function googleCalendarUrl(event: CalendarEvent, url: string) {
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${stamp(event.startAt)}/${stamp(event.endAt ?? event.startAt)}`,
    details: `${event.description.slice(0, 800)}\n\n${url}`,
    location: event.venue,
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}
