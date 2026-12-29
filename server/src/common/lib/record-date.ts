import { BadRequestException } from '@nestjs/common';

/** Older years are typing mistakes */
const EARLIEST_DATE = '2000-01-01';

/** Money can be recorded later than it moved, but not before it did */
export function checkRecordDate(date: string | undefined) {
  if (!date) return;

  // It can already be tomorrow for the user, but nowhere is more than UTC+14
  const latestDate = new Date(Date.now() + 14 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  if (date.slice(0, 10) > latestDate) {
    throw new BadRequestException('The date cannot be in the future');
  }
  if (date < EARLIEST_DATE) {
    throw new BadRequestException('Check the year of the date');
  }
}
