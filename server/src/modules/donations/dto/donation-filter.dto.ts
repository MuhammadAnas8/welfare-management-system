import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { RecordFilterDto } from '../../../common/dto/record-filter.dto.js';
import { DonationStatus } from '../enums/donation.enum.js';

export class DonationFilterDto extends RecordFilterDto {
  @ApiPropertyOptional({
    enum: DonationStatus,
    default: DonationStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(DonationStatus)
  status?: DonationStatus;

  @ApiPropertyOptional({
    enum: ['true'],
    description: 'Only donations given directly to Head Office',
  })
  @IsOptional()
  @IsIn(['true'])
  head_office?: 'true';
}
