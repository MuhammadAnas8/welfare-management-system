import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator.js';
import { BranchFilterDto } from '../../../common/dto/branch-filter.dto.js';
import { ClientIdDto } from '../../../common/dto/client-id.dto.js';

export class CreateDonorDto extends ClientIdDto {
  @ApiPropertyOptional({ description: 'Leave out for Head Office' })
  @IsOptional()
  @IsUUID()
  branch_id?: string;

  @ApiProperty({ example: 'Muhammad Ali' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: '+923001234567' })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  phone?: string;
}

/** Like IsOptional, but null is refused */
const CanLeaveOut = () =>
  ValidateIf((_dto: object, value: unknown) => value !== undefined);

export class UpdateDonorDto {
  @ApiPropertyOptional({ description: 'Moves the donor. null is Head Office.' })
  @IsOptional()
  @IsUUID()
  branch_id?: string | null;

  @ApiPropertyOptional()
  @CanLeaveOut()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiPropertyOptional({ description: 'false when they no longer donate' })
  @CanLeaveOut()
  @IsBoolean()
  is_active?: boolean;
}

export enum DonorStatus {
  /** Gave monthly, and this month is not paid */
  DUE = 'due',
  /** This month is paid */
  PAID = 'paid',
  /** Never paid for a month */
  ONE_TIME = 'one_time',
  INACTIVE = 'inactive',
  /** Also people who no longer donate */
  ALL = 'all',
}

export class DonorFilterDto extends BranchFilterDto {
  @ApiPropertyOptional({ description: 'Part of a name or phone' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    enum: DonorStatus,
    description: 'Everyone who still donates when left out',
  })
  @IsOptional()
  @IsEnum(DonorStatus)
  status?: DonorStatus;

  @ApiPropertyOptional({ enum: ['true'], description: "Head Office's own" })
  @IsOptional()
  @IsIn(['true'])
  head_office?: 'true';
}

export class DonorResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'null is Head Office',
  })
  branch_id!: string | null;
  @ApiProperty() branch_name!: string;
  @ApiProperty() currency!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty() is_active!: boolean;
  @ApiProperty() created_at!: string;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Last paid month, as its first day',
  })
  paid_until!: string | null;
  @ApiProperty({ type: String, nullable: true })
  last_donation_date!: string | null;
  @ApiProperty() donation_count!: number;
}

export class DonorDonationDto {
  @ApiProperty() id!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() currency!: string;
  @ApiProperty() donation_date!: string;
  @ApiProperty({ type: String, nullable: true }) covers_from!: string | null;
  @ApiProperty({ type: String, nullable: true }) covers_to!: string | null;
  @ApiProperty() branch_name!: string;
}

export class DonorDetailsDto extends DonorResponseDto {
  @ApiProperty({
    type: [DonorDonationDto],
    description: 'Newest first, without voided ones',
  })
  donations!: DonorDonationDto[];
}
