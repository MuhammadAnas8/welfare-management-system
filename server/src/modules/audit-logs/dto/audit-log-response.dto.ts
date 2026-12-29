import { ApiProperty } from '@nestjs/swagger';
import { AuditSubject } from './audit-log-filter.dto.js';

export class AuditLogResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: 'UPDATE' }) action!: string;
  @ApiProperty({ enum: AuditSubject }) subject!: string;
  @ApiProperty() entity_id!: string;
  @ApiProperty() created_at!: string;

  @ApiProperty({ type: String, nullable: true, description: 'Who did it' })
  user_name!: string | null;
  @ApiProperty({ type: String, nullable: true }) user_email!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'null for transfers, which have a sender and a receiver',
  })
  branch_name!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The sender of a transfer. null is Head Office.',
  })
  from_branch_name!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The receiver of a transfer. null is Head Office.',
  })
  to_branch_name!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The user who was changed',
  })
  target_name!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Of the amount, or of what was sent',
  })
  currency!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Before the change. An expense can move to Head Office money.',
  })
  old_currency!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Of what a transfer asked for or delivered',
  })
  received_currency!: string | null;

  @ApiProperty({
    type: Object,
    nullable: true,
    description: 'The record before the change',
  })
  old_data!: Record<string, unknown> | null;
  @ApiProperty({
    type: Object,
    nullable: true,
    description: 'Only the fields that were sent',
  })
  new_data!: Record<string, unknown> | null;
}
