const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

type DayHours = { open: string; close: string };
export type OpeningStatus = { isOpen: boolean | null; closesAt: string | null; opensAt: string | null };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getDayHours(schedule: unknown, day: string): DayHours | null {
  if (!isRecord(schedule) || !isRecord(schedule[day])) return null;
  const hours = schedule[day];
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (
    typeof hours.open !== "string" ||
    typeof hours.close !== "string" ||
    !timePattern.test(hours.open) ||
    !timePattern.test(hours.close)
  ) return null;

  return { open: hours.open, close: hours.close };
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function hasWorkingHours(schedule: unknown): boolean {
  return weekdays.some((day) => getDayHours(schedule, day) !== null);
}

export function getOpeningStatus(
  schedule: unknown,
  fallbackIsOpen: boolean | null | undefined,
  now: Date = new Date(),
): OpeningStatus {
  if (!hasWorkingHours(schedule)) {
    return { isOpen: fallbackIsOpen ?? null, closesAt: null, opensAt: null };
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Amman",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const day = parts.find((part) => part.type === "weekday")?.value.toLowerCase();
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  const dayIndex = weekdays.indexOf(day as (typeof weekdays)[number]);
  if (dayIndex < 0 || !Number.isFinite(hour) || !Number.isFinite(minute)) {
    return { isOpen: fallbackIsOpen ?? null, closesAt: null, opensAt: null };
  }

  const nowMinutes = hour * 60 + minute;
  const today = getDayHours(schedule, weekdays[dayIndex]);
  const yesterday = getDayHours(schedule, weekdays[(dayIndex + 6) % 7]);

  if (yesterday) {
    const yesterdayOpen = timeToMinutes(yesterday.open);
    const yesterdayClose = timeToMinutes(yesterday.close);
    if (yesterdayOpen > yesterdayClose && nowMinutes < yesterdayClose) {
      return fallbackIsOpen === false
        ? { isOpen: false, closesAt: null, opensAt: getNextOpeningTime(schedule, dayIndex, nowMinutes) }
        : { isOpen: true, closesAt: yesterday.close, opensAt: null };
    }
  }

  if (!today) {
    return {
      isOpen: false,
      closesAt: null,
      opensAt: getNextOpeningTime(schedule, dayIndex, nowMinutes),
    };
  }

  const opensAt = timeToMinutes(today.open);
  const closesAt = timeToMinutes(today.close);
  const isOpen = opensAt < closesAt
    ? nowMinutes >= opensAt && nowMinutes < closesAt
    : opensAt > closesAt && (nowMinutes >= opensAt || nowMinutes < closesAt);

  const isActuallyOpen = isOpen && fallbackIsOpen !== false;
  return {
    isOpen: isActuallyOpen,
    closesAt: isActuallyOpen ? today.close : null,
    opensAt: isActuallyOpen ? null : getNextOpeningTime(schedule, dayIndex, nowMinutes),
  };
}

function getNextOpeningTime(schedule: unknown, dayIndex: number, nowMinutes: number): string | null {
  for (let daysAhead = 0; daysAhead < weekdays.length; daysAhead++) {
    const hours = getDayHours(schedule, weekdays[(dayIndex + daysAhead) % weekdays.length]);
    if (!hours) continue;

    const opensAt = timeToMinutes(hours.open);
    const closesAt = timeToMinutes(hours.close);
    if (opensAt === closesAt || (daysAhead === 0 && opensAt <= nowMinutes)) continue;
    return hours.open;
  }

  return null;
}
