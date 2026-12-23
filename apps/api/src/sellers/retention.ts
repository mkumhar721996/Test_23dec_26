const RETENTION_YEARS = 10;
const RETENTION_MONTHS = 10;
const RETENTION_DAYS = 1;

/** storedAt + 10 years, 10 months and 1 day (UTC, month-end clamped). */
export function retentionCutoff(storedAt: Date): Date {
  const total = storedAt.getUTCFullYear() * 12 + storedAt.getUTCMonth() + RETENTION_YEARS * 12 + RETENTION_MONTHS;
  const year = Math.floor(total / 12);
  const month = total % 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(
      year,
      month,
      Math.min(storedAt.getUTCDate(), lastDay) + RETENTION_DAYS,
      storedAt.getUTCHours(),
      storedAt.getUTCMinutes(),
      storedAt.getUTCSeconds(),
      storedAt.getUTCMilliseconds(),
    ),
  );
}

/** Viewable until the cut-off; false only when `now` is strictly after it. */
export function isViewable(storedAt: Date, now: Date): boolean {
  return now.getTime() <= retentionCutoff(storedAt).getTime();
}
