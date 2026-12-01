const NEW_YORK = "America/New_York";

const LAST_DAY = 25;

/** Puzzles unlock at midnight in New York, whatever the offset (EST in December). */
export function unlockAt(year: number, day: number): Temporal.Instant {
  return Temporal.ZonedDateTime.from({ timeZone: NEW_YORK, year, month: 12, day }).toInstant();
}

export function currentYear(now = Temporal.Now.instant()): number {
  return now.toZonedDateTimeISO(NEW_YORK).year;
}

/** The puzzle of the day, or undefined outside of December 1st to 25th of `year`. */
export function todaysDay(year: number, now = Temporal.Now.instant()): number | undefined {
  const today = now.toZonedDateTimeISO(NEW_YORK);
  if (today.year !== year || today.month !== 12 || today.day > LAST_DAY) return undefined;
  return today.day;
}

/** Milliseconds until the puzzle unlocks; zero or negative once it has. */
export function untilUnlock(year: number, day: number, now = Temporal.Now.instant()): number {
  return unlockAt(year, day).epochMilliseconds - now.epochMilliseconds;
}

export function isUnlocked(year: number, day: number, now = Temporal.Now.instant()): boolean {
  return untilUnlock(year, day, now) <= 0;
}

/** `95_000` becomes `1m 35s`. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(total / 86_400);
  const hours = Math.floor((total % 86_400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [days && `${days}d`, hours && `${hours}h`, minutes && `${minutes}m`, (seconds || total === 0) && `${seconds}s`]
    .filter(Boolean)
    .join(" ");
}

export function padDay(day: number): string {
  return String(day).padStart(2, "0");
}

export function parseDay(value: string): number {
  const day = Number(value);
  if (!Number.isInteger(day) || day < 1 || day > LAST_DAY) {
    throw new Error(`"${value}" is not a day between 1 and ${LAST_DAY}`);
  }
  return day;
}
