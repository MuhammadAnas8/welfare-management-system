import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { BranchFilterDto } from '../../../common/dto/branch-filter.dto.js';
import { TransferStatus } from '../enums/transfer-status.enum.js';

/** Sent, and waiting for the current user to confirm it */
export const TO_CONFIRM = 'to_confirm';

const STATUSES = [...Object.values(TransferStatus), TO_CONFIRM];

export class TransferFilterDto extends BranchFilterDto {
  @ApiPropertyOptional({ enum: STATUSES })
  @IsOptional()
  @IsIn(STATUSES)
  status?: string;
}
