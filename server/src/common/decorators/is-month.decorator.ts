import { applyDecorators } from '@nestjs/common';
import { Matches } from 'class-validator';

/** A month, as its first day */
export const IsMonth = () =>
  applyDecorators(
    Matches(/^2\d{3}-(0[1-9]|1[0-2])-01$/, {
      message: '$property must be the first day of a month, such as 2026-01-01',
    }),
  );
