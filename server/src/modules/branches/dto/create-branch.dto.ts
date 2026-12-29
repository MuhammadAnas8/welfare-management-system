import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator.js';
import { CurrencyCode } from '../../donations/enums/currency.enum.js';

export class CreateBranchDto {
  @ApiProperty({ example: 'Main Branch' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'Pakistan', default: 'Pakistan' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @IsOptional()
  country?: string;

  @ApiProperty({
    enum: CurrencyCode,
    default: CurrencyCode.PKR,
    description: "The branch's only currency. Locked once it has records.",
  })
  @IsEnum(CurrencyCode)
  @IsOptional()
  currency_code?: CurrencyCode;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'Central operations branch',
  })
  @Trim()
  @IsString()
  @MaxLength(500)
  @IsOptional()
  description?: string | null;
}
