import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { IsDay } from '../../../common/decorators/is-day.decorator.js';
import { PaymentMethod } from '../enums/payment-method.enum.js';

export class UpdateDonationDto {
  @ApiPropertyOptional({ example: 'John Doe' })
  @IsString()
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
}
