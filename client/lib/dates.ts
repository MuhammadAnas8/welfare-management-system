import { format, startOfMonth, startOfYear, subDays } from "date-fns";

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
