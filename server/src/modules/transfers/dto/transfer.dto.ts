import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { ClientIdDto } from '../../../common/dto/client-id.dto.js';

const MIN_AMOUNT = 0.001;

export class SendTransferDto extends ClientIdDto {
  @ApiPropertyOptional({ description: 'Leave out to send from Head Office' })
  @IsOptional()
  @IsUUID()
  from_branch_id?: string;

  @ApiPropertyOptional({ description: 'Leave out to send to Head Office' })
  @IsOptional()
  @IsUUID()
  to_branch_id?: string;

  @ApiProperty({ example: 1000, description: "In the sender's currency" })
  @IsNumber()
  @Min(MIN_AMOUNT)
  amount!: number;

  @ApiPropertyOptional({ example: 'Monthly collection' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class RequestTransferDto extends ClientIdDto {
  @ApiProperty({ description: 'The branch that needs the money' })
  @IsUUID()
  branch_id!: string;

  @ApiProperty({ example: 1000, description: "In the branch's currency" })
  @IsNumber()
  @Min(MIN_AMOUNT)
  amount!: number;

  @ApiProperty({ example: 'Emergency medical help' })
  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class AssignTransferDto {
  @ApiPropertyOptional({ description: 'Leave out to send from Head Office' })
  @IsOptional()
  @IsUUID()
  from_branch_id?: string;

  @ApiProperty({ example: 1000, description: "In the sender's currency" })
  @IsNumber()
  @Min(MIN_AMOUNT)
  amount!: number;
}

export class ReceiveTransferDto {
  @ApiProperty({
    example: 75500,
    description: "What really arrived, in the receiver's currency",
  })
  @IsNumber()
  @Min(MIN_AMOUNT)
  received_amount!: number;
}

/** Send only what was wrong */
export class CorrectTransferDto {
  @ApiPropertyOptional({
    example: 1000,
    description:
      'What was sent. Only the sender or Head Office can correct it.',
  })
  @IsOptional()
  @IsNumber()
  @Min(MIN_AMOUNT)
  amount?: number;

  @ApiPropertyOptional({
    example: 75500,
    description: 'What arrived. Only the receiver can correct it.',
  })
  @IsOptional()
  @IsNumber()
  @Min(MIN_AMOUNT)
  received_amount?: number;
}

export class RejectTransferDto {
  @ApiProperty({ example: 'The money never arrived' })
  @IsString()
  @IsNotEmpty()
  reason!: string;
}
