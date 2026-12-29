import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { CurrencyCode } from '../../donations/enums/currency.enum.js';

export class CreateBranchDto {
  @ApiProperty({ example: 'Main Branch' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'Pakistan', default: 'Pakistan' })
  @IsString()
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

  @ApiPropertyOptional({ example: 'Central operations branch' })
  @IsString()
  @IsOptional()
  description?: string;
}
