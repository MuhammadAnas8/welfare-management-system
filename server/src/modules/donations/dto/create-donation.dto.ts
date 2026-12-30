import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateIf,
} from 'class-validator';
import { IsDay } from '../../../common/decorators/is-day.decorator.js';
import { IsMonth } from '../../../common/decorators/is-month.decorator.js';
import { Trim } from '../../../common/decorators/trim.decorator.js';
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

  @ApiPropertyOptional({
    description: 'Leave out for someone new, and send their name instead',
  })
  @IsOptional()
  @IsUUID()
  donor_id?: string;

  @ApiPropertyOptional({ example: 'Muhammad Ali' })
  @ValidateIf(({ donor_id }: CreateDonationDto) => !donor_id)
  @Trim()
  @IsString()
  @IsNotEmpty()
  donor_name?: string;

  @ApiPropertyOptional({ example: '+923001234567' })
  @Trim()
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

  @ApiPropertyOptional({
    example: '2026-01-01',
    description: 'First month it pays for. Leave out for a one-time donation.',
  })
  @IsOptional()
  @IsMonth()
  covers_from?: string;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Last month it pays for',
  })
  @IsOptional()
  @IsMonth()
  covers_to?: string;
}
