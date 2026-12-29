import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { BranchFilterDto } from '../../../common/dto/branch-filter.dto.js';

const DAY_MESSAGE = 'day must be a date such as 2026-12-29';

export enum AuditSubject {
  DONATIONS = 'donations',
  EXPENSES = 'expenses',
  TRANSFERS = 'transfers',
  BRANCHES = 'branches',
  /** Accounts, and who is in which branch */
  USERS = 'users',
}

export class AuditLogFilterDto extends BranchFilterDto {
  @ApiPropertyOptional({ enum: AuditSubject })
  @IsOptional()
  @IsEnum(AuditSubject)
  subject?: AuditSubject;

  @ApiPropertyOptional({
    description: 'Part of the name or email of who did it',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    example: '2026-12-29',
    description: 'One day, in Pakistan time',
  })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: DAY_MESSAGE })
  // Strict also refuses days that don't exist, such as 31 February
  @IsISO8601({ strict: true }, { message: DAY_MESSAGE })
  day?: string;
}
