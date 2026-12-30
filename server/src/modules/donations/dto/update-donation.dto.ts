import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsString,
  IsNumber,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  Min,
} from 'class-validator';
import { IsMonth } from '../../../common/decorators/is-month.decorator.js';
import { Trim } from '../../../common/decorators/trim.decorator.js';
import { IsDay } from '../../../common/decorators/is-day.decorator.js';
import { PaymentMethod } from '../enums/payment-method.enum.js';

export class UpdateDonationDto {
  @ApiPropertyOptional({
    description: 'null for someone new, with their name',
  })
  @IsOptional()
  @IsUUID()
  donor_id?: string | null;

  @ApiPropertyOptional({ example: 'John Doe' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  donor_name?: string;

  @ApiPropertyOptional({ example: '+923001234567' })
  @IsString()
  @IsOptional()
  donor_phone?: string;

  @ApiPropertyOptional({ example: 5000 })
  @IsOptional()
  @IsNumber()
  @Min(0.001)
  amount?: number;

  @ApiPropertyOptional({ example: '2026-12-29' })
  @IsOptional()
  @IsDay()
  donation_date?: string;

  @ApiPropertyOptional({ enum: PaymentMethod })
  @IsOptional()
  @IsEnum(PaymentMethod)
  payment_method?: PaymentMethod;

  @ApiPropertyOptional({
    example: '2026-01-01',
    description: 'Send both months, or null for both for a one-time donation',
  })
  @IsOptional()
  @IsMonth()
  covers_from?: string | null;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsMonth()
  covers_to?: string | null;
}
