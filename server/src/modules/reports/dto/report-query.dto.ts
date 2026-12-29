import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { ReportType } from '../report-period.js';

export class ReportQueryDto {
  @ApiProperty({ enum: ReportType })
  @IsEnum(ReportType)
  type!: ReportType;

  @ApiProperty({ example: 2026, minimum: 2000, maximum: 2100 })
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year!: number;

  @ApiPropertyOptional({
    example: 4,
    description:
      'The month (1 to 12) or quarter (1 to 4). Not used for a year.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  period?: number;

  @ApiPropertyOptional({
    example: 'branch-uuid',
    description: 'Leave out for every branch the user manages',
  })
  @IsOptional()
  @IsUUID()
  branch_id?: string;
}

export class ReportRecordsQueryDto extends ReportQueryDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  // Query values are text, and Boolean("false") is true
  @Transform(({ value }) => value === 'true', { toClassOnly: true })
  @IsBoolean()
  include_donors?: boolean;
}
