import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { IsDay } from '../../../common/decorators/is-day.decorator.js';
import { ClientIdDto } from '../../../common/dto/client-id.dto.js';
import { PaymentMethod } from '../enums/payment-method.enum.js';

/** The currency is always the branch's, or PKR for Head Office, so it is not sent */
export class CreateDonationDto extends ClientIdDto {
  @ApiPropertyOptional({
    example: 'branch-uuid',
    description: 'Leave out for a donation straight to Head Office',
  })
  @IsOptional()
  @IsUUID()
  branch_id?: string;

  @ApiProperty({ example: 'Muhammad Ali' })
  @IsString()
  @IsNotEmpty()
  donor_name!: string;

  @ApiPropertyOptional({ example: '+923001234567' })
  @IsString()
  @IsOptional()
  donor_phone?: string;

  @ApiProperty({ example: 5000 })
  @IsNumber()
  @Min(0.001)
  amount!: number;

  @ApiPropertyOptional({
    example: '2026-12-29',
    description: 'When the money was given. Today if left out.',
  })
  @IsOptional()
  @IsDay()
  donation_date?: string;

  @ApiPropertyOptional({ enum: PaymentMethod })
  @IsOptional()
  @IsEnum(PaymentMethod)
  payment_method?: PaymentMethod;
}
