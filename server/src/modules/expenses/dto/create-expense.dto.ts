import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsEnum,
  IsOptional,
  IsUUID,
  Min,
  IsDateString,
} from 'class-validator';
import { ClientIdDto } from '../../../common/dto/client-id.dto.js';
import { ExpenseCategory, FundSource } from '../enums/expense.enum.js';

export class CreateExpenseDto extends ClientIdDto {
  @ApiProperty({ example: 'branch-uuid' })
  @IsUUID()
  @IsNotEmpty()
  branch_id!: string;

  @ApiProperty({ example: 'Medicine for a patient' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional({
    example: 'Surgery at the city hospital',
    nullable: true,
    description: "Required when the category is 'other'",
  })
  @IsString()
  @IsOptional()
  description?: string | null;

  @ApiProperty({ enum: ExpenseCategory, example: ExpenseCategory.MEDICAL })
  @IsEnum(ExpenseCategory)
  category!: ExpenseCategory;

  @ApiProperty({ example: 1500.5 })
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiProperty({
    enum: FundSource,
    example: FundSource.LOCAL,
    description:
      "local: branch money, in the branch's currency. ho: Head Office money, in PKR",
  })
  @IsEnum(FundSource)
  fund_source!: FundSource;

  @ApiPropertyOptional({ example: '2026-05-09' })
  @IsDateString()
  @IsOptional()
  expense_date?: string;
}
