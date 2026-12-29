import { BadRequestException } from '@nestjs/common';

export enum ReportType {
  MONTH = 'month',
  QUARTER = 'quarter',
  YEAR = 'year',
}

export interface ReportPeriod {
  /** First day, as YYYY-MM-DD */
  from: string;
  /** First day after the period */
  to: string;
  /** First day of the period before */
  previous_from: string;
  is_complete: boolean;
}

/** 7 would make years run from July to June. The app's labels assume January. */
const YEAR_STARTS_IN_MONTH = 1;

const MONTHS: Record<ReportType, number> = {
  [ReportType.MONTH]: 1,
  [ReportType.QUARTER]: 3,
  [ReportType.YEAR]: 12,
};

/**
 * Turns a choice such as quarter 4 of 2026 into days.
 *
 * Counts in months and returns text, because a Date would shift the day with
 * the server's time zone.
 */
export function getReportPeriod(
  type: ReportType,
  year: number,
  period: number | undefined,
  today = getToday(),
): ReportPeriod {
  const length = MONTHS[type];
  const number = type === ReportType.YEAR ? 1 : period;

  if (!number || number > 12 / length) {
    throw new BadRequestException(`Choose a ${type} from 1 to ${12 / length}`);
  }

  const yearOffset = type === ReportType.MONTH ? 0 : YEAR_STARTS_IN_MONTH - 1;
  const start = year * 12 + yearOffset + (number - 1) * length;
  const from = toFirstDay(start);
  const to = toFirstDay(start + length);

  // YYYY-MM-DD text sorts by date
  if (from > today) {
    throw new BadRequestException("This period hasn't started yet");
  }

  return {
    from,
    to,
    previous_from: toFirstDay(start - length),
    is_complete: to <= today,
  };
}

function toFirstDay(monthIndex: number) {
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

/** The day in Pakistan. The en-CA format is YYYY-MM-DD. */
function getToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}
