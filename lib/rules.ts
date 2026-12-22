export const CLUB_TIME_ZONE = "Asia/Kolkata";
export const CLOSING_SOON_DAYS = 7;

const DAY = 86_400_000;

const wallClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: CLUB_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function toInputValue(date: Date) {
  return wallClock.format(date).replace(" ", "T");
}

export function fromInputValue(value: string) {
  const asUtc = Date.parse(`${value}Z`);
  if (Number.isNaN(asUtc)) return new Date(NaN);
  const offset = Date.parse(`${toInputValue(new Date(asUtc))}Z`) - asUtc;
  return new Date(asUtc - offset);
}

export function startOfClubDay(now: Date) {
  return fromInputValue(`${toInputValue(now).slice(0, 10)}T00:00`);
}

export function isPastEvent(
  event: { startAt: Date; endAt: Date | null },
  now: Date,
) {
  return event.endAt ? event.endAt < now : event.startAt < startOfClubDay(now);
}

export function registrationState(
  event: {
    startAt: Date;
    endAt: Date | null;
    regStatus: "OPEN" | "CLOSED" | "COMPLETED";
  },
  now: Date,
) {
  return isPastEvent(event, now) ? "COMPLETED" : event.regStatus;
}

export function deadlineState(deadline: Date | null, now: Date) {
  if (!deadline) return null;
  const left = deadline.getTime() - now.getTime();
  if (left < 0) return "passed";
  return left <= CLOSING_SOON_DAYS * DAY ? "soon" : "later";
}

export function daysUntil(date: Date, now: Date) {
  return Math.round((startOfClubDay(date).getTime() - startOfClubDay(now).getTime()) / DAY);
}

const relative = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });

export function ago(date: Date, now: Date) {
  const minutes = Math.round((date.getTime() - now.getTime()) / 60_000);
  if (minutes > -1) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -24 * 60) return relative.format(Math.round(minutes / 60), "hour");
  const days = daysUntil(date, now);
  return days > -7 ? relative.format(days, "day") : formatDate(date);
}

export function greeting(now: Date) {
  const hour = Number(toInputValue(now).slice(11, 13));
  return hour < 5 || hour > 16 ? "Good evening" : hour < 12 ? "Good morning" : "Good afternoon";
}

export const readingMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 220));

export const isLink = (value: string) => /^https?:\/\/\S+$/.test(value);

export function slugify(title: string) {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

export function imageType(bytes: Uint8Array) {
  const starts = (...signature: number[]) =>
    signature.every((byte, i) => bytes[i] === byte);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (
    starts(0x52, 0x49, 0x46, 0x46) &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-IN", {
    timeZone: CLUB_TIME_ZONE,
    ...options,
  });
  return (date: Date) => formatter.format(date);
};

export const formatDate = format({ day: "numeric", month: "short", year: "numeric" });
export const formatTime = format({ hour: "numeric", minute: "2-digit" });
export const formatWeekday = format({ weekday: "long", day: "numeric", month: "long" });
export const formatDateTime = format({
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
export const formatDay = format({ day: "numeric" });
export const formatMonthYear = format({ month: "long", year: "numeric" });
export const formatMonth = format({ month: "short" });

export function byCollege<T extends { name: string; college: string }>(branches: T[]) {
  const colleges = new Map<string, T[]>();
  for (const branch of branches) colleges.set(branch.college, [...(colleges.get(branch.college) ?? []), branch]);
  const groups = [...colleges];
  return {
    alone: groups
      .flatMap(([, items]) => (items.length === 1 ? items : []))
      .sort((a, b) => a.name.localeCompare(b.name)),
    shared: groups.filter(([, items]) => items.length > 1),
  };
}
