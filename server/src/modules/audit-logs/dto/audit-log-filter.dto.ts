import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsDay } from '../../../common/decorators/is-day.decorator.js';
import { BranchFilterDto } from '../../../common/dto/branch-filter.dto.js';

export enum AuditSubject {
  DONATIONS = 'donations',
  DONORS = 'donors',
  EXPENSES = 'expenses',
  TRANSFERS = 'transfers',
  BRANCHES = 'branches',
  /** Accounts, and who is in which branch */
  USERS = 'users',
  /** Opening balances and reference rates */
  FUNDS = 'funds',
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
  @IsDay()
  day?: string;
}
