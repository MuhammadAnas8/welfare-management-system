import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { RecordFilterDto } from '../../../common/dto/record-filter.dto.js';
import { ExpenseCategory, ExpenseStatus } from '../enums/expense.enum.js';

/** Voided expenses keep the status they had, and are only listed when asked for */
export const VOIDED = 'voided';

const STATUSES = [...Object.values(ExpenseStatus), VOIDED];

export class ExpenseFilterDto extends RecordFilterDto {
  @ApiPropertyOptional({ enum: STATUSES })
  @IsOptional()
  @IsIn(STATUSES)
  status?: string;

  @ApiPropertyOptional({ enum: ExpenseCategory })
  @IsOptional()
  @IsEnum(ExpenseCategory)
  category?: ExpenseCategory;
}
