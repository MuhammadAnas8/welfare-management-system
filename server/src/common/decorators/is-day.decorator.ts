import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

const options = {
  message: '$property must be a date such as 2026-12-29',
};

/** A date without a time. Refuses days that don't exist, such as 31 February. */
export const IsDay = () =>
  applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, options),
    IsISO8601({ strict: true }, options),
  );
