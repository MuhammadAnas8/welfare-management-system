import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { BranchFilterDto } from '../../../common/dto/branch-filter.dto.js';
import { ExpenseStatus } from '../enums/expense.enum.js';

export class ExpenseFilterDto extends BranchFilterDto {
  @ApiPropertyOptional({ enum: ExpenseStatus })
  @IsOptional()
  @IsEnum(ExpenseStatus)
  status?: ExpenseStatus;
}
