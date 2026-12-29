import type { ReportType } from "@/types/api/reports.types";

/** A choice such as quarter 4 of 2026. A year is always period 1. */
export interface PeriodChoice {
  type: ReportType;
  year: number;
  period: number;
}

const MONTHS: Record<ReportType, number> = { month: 1, quarter: 3, year: 12 };

/** The server accepts nothing earlier */
const FIRST_YEAR = 2000;

// Months are counted from year 0, so moving between periods is plain addition

function getStart({ type, year, period }: PeriodChoice) {
  return year * 12 + (period - 1) * MONTHS[type];
}

function fromMonth(type: ReportType, monthIndex: number): PeriodChoice {
  return {
    type,
    year: Math.floor(monthIndex / 12),
    period: Math.floor((monthIndex % 12) / MONTHS[type]) + 1,
  };
}

/** Days follow Pakistan time, like the server */
function getCurrentMonth() {
  const [year, month] = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
  })
    .format(new Date())
    .split("-")
    .map(Number);
  return year * 12 + month - 1;
}

/** The latest finished month */
export function getDefaultPeriod() {
  return fromMonth("month", getCurrentMonth() - 1);
}

export function getPreviousPeriod(choice: PeriodChoice) {
  return fromMonth(choice.type, getStart(choice) - MONTHS[choice.type]);
}

export function getNextPeriod(choice: PeriodChoice) {
  return fromMonth(choice.type, getStart(choice) + MONTHS[choice.type]);
}

export function hasPreviousPeriod(choice: PeriodChoice) {
  return getStart(choice) > FIRST_YEAR * 12;
}

/** Periods that haven't started can't be chosen */
export function hasNextPeriod(choice: PeriodChoice) {
  return getStart(getNextPeriod(choice)) <= getCurrentMonth();
}

/** Keeps the end of the old choice: 2026 becomes its last quarter that has started */
export function changePeriodType(choice: PeriodChoice, type: ReportType) {
  const end = getStart(choice) + MONTHS[choice.type] - 1;
  return fromMonth(type, Math.min(end, getCurrentMonth()));
}

/** Reads the address. Anything missing or wrong gives the default. */
export function parsePeriod(searchParams: URLSearchParams): PeriodChoice {
  const type = searchParams.get("type") as ReportType;
  const year = Number(searchParams.get("year"));
  const period = type === "year" ? 1 : Number(searchParams.get("period"));

  const isValid =
    Object.hasOwn(MONTHS, type) &&
    Number.isInteger(year) &&
    year >= FIRST_YEAR &&
    Number.isInteger(period) &&
    period >= 1 &&
    period <= 12 / MONTHS[type] &&
    getStart({ type, year, period }) <= getCurrentMonth();

  return isValid ? { type, year, period } : getDefaultPeriod();
}

/** For the address and the API, where a year has no period */
export function toPeriodParams({ type, year, period }: PeriodChoice) {
  return { type, year, ...(type !== "year" && { period }) };
}

/** `month` counts from 1 */
export function getMonthName(month: number, style: "long" | "short" = "long") {
  return new Intl.DateTimeFormat("en", { month: style }).format(
    new Date(2000, month - 1, 1)
  );
}

/** "December 2026", "Q4 2026" or "2026" */
export function getPeriodLabel({ type, year, period }: PeriodChoice) {
  if (type === "month") return `${getMonthName(period)} ${year}`;
  if (type === "quarter") return `Q${period} ${year}`;
  return String(year);
}

/** The months of a quarter: "Oct – Dec" */
export function getPeriodHint({ type, period }: PeriodChoice) {
  if (type !== "quarter") return undefined;

  const first = (period - 1) * 3 + 1;
  return `${getMonthName(first, "short")} – ${getMonthName(first + 2, "short")}`;
}

/** Sorts well in a folder: "2026-11", "2026-Q4" or "2026" */
export function getPeriodCode({ type, year, period }: PeriodChoice) {
  if (type === "month") return `${year}-${String(period).padStart(2, "0")}`;
  if (type === "quarter") return `${year}-Q${period}`;
  return String(year);
}
