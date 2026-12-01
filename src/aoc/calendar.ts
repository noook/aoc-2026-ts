/** Puzzles unlock at midnight in New York, which is a fixed UTC-5 in December. */
const UNLOCK_UTC_HOUR = 5;

export const LAST_DAY = 25;

export function unlockAt(year: number, day: number): Date {
  return new Date(Date.UTC(year, 11, day, UNLOCK_UTC_HOUR));
}

function newYorkParts(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const read = (type: string): number => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day") };
}

export function currentYear(now = new Date()): number {
  return newYorkParts(now).year;
}

/** The puzzle of the day, or undefined outside of December 1st to 25th of `year`. */
export function todaysDay(year: number, now = new Date()): number | undefined {
  const today = newYorkParts(now);
  if (today.year !== year || today.month !== 12 || today.day > LAST_DAY) return undefined;
  return today.day;
}

export function isUnlocked(year: number, day: number, now = new Date()): boolean {
  return now.getTime() >= unlockAt(year, day).getTime();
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
