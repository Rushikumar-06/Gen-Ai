import { startOfClubDay } from "./rules.ts";

const DAY = 86_400_000;
export const SCHEDULE_DAYS = 28;

export function dayIndex(date: Date, now: Date) {
  return Math.round((startOfClubDay(date).getTime() - startOfClubDay(now).getTime()) / DAY);
}

export type ScheduleItem = { id: string; startAt: Date; endAt: Date | null };

export function layoutSchedule<T extends ScheduleItem>(items: T[], now: Date, labelDays: number) {
  const laneEnds: number[] = [];
  return items
    .map((item) => ({
      item,
      from: Math.max(0, dayIndex(item.startAt, now)),
      to: Math.min(SCHEDULE_DAYS - 1, dayIndex(item.endAt ?? item.startAt, now)),
    }))
    .filter(({ from, to }) => from < SCHEDULE_DAYS && to >= 0)
    .map((entry) => {
      const flip = entry.from + labelDays > SCHEDULE_DAYS;
      const start = flip ? Math.max(0, Math.min(entry.from, entry.to + 1 - labelDays)) : entry.from;
      const end = flip ? entry.to + 1 : Math.max(entry.to + 1, entry.from + labelDays);
      return { ...entry, flip, start, end };
    })
    .sort((a, b) => a.start - b.start)
    .map((entry) => {
      const free = laneEnds.findIndex((end) => end <= entry.start);
      const lane = free === -1 ? laneEnds.length : free;
      laneEnds[lane] = entry.end;
      return { ...entry, lane };
    });
}
