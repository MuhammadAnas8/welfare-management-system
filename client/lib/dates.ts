import {
  addMonths,
  differenceInCalendarMonths,
  format,
  parseISO,
  startOfMonth,
  startOfYear,
  subDays,
} from "date-fns";

const EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Mirrors the server's rule: mistakes can be corrected for 7 days. */
export function isEditWindowOver(since: string) {
  return Date.now() > new Date(since).getTime() + EDIT_WINDOW_MS;
}

const toDay = (date: Date) => format(date, "yyyy-MM-dd");

/** Today in the user's time zone, as YYYY-MM-DD */
export const getToday = () => toDay(new Date());

export type Period = "this-month" | "last-month" | "this-year" | "last-year";

export const PERIOD_LABELS: Record<Period, string> = {
  "this-month": "This month",
  "last-month": "Last month",
  "this-year": "This year",
  "last-year": "Last year",
};

/** First and last day, both included */
export function getPeriodDays(period: Period | undefined) {
  if (!period) return {};

  const now = new Date();
  const start = period.endsWith("month") ? startOfMonth(now) : startOfYear(now);
  if (period.startsWith("this")) return { from: toDay(start), to: toDay(now) };

  const end = subDays(start, 1);
  return {
    from: toDay(period === "last-month" ? startOfMonth(end) : startOfYear(end)),
    to: toDay(end),
  };
}

/**
 * Months are the first day of the month, such as "2026-01-01", so they can be
 * compared like dates.
 */
export const getThisMonth = () => toDay(startOfMonth(new Date()));

export const moveMonth = (month: string, by: number) =>
  toDay(addMonths(parseISO(month), by));

/** How many months, with the first and the last */
export const countMonths = (from: string, to: string) =>
  differenceInCalendarMonths(parseISO(to), parseISO(from)) + 1;

export const formatMonth = (month: string) =>
  format(parseISO(month), "MMM yyyy");

/** "Jan 2026", "Jan – Jun 2026" or "Nov 2026 – Feb 2027" */
export function formatMonths(from: string, to: string) {
  if (from === to) return formatMonth(from);

  const isSameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${format(parseISO(from), isSameYear ? "MMM" : "MMM yyyy")} – ${formatMonth(to)}`;
}
