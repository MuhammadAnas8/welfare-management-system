import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { IsDay } from '../decorators/is-day.decorator.js';
import { BranchFilterDto } from './branch-filter.dto.js';

/** For lists that can be searched and limited to a period */
export class RecordFilterDto extends BranchFilterDto {
  @ApiPropertyOptional({ description: 'Part of a name, title or number' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ example: '2026-12-01', description: 'First day' })
  @IsOptional()
  @IsDay()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'Last day' })
  @IsOptional()
  @IsDay()
  to?: string;
}
