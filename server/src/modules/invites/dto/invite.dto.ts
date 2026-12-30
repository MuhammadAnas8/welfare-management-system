import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator.js';
import { BranchRole } from '../../users/enums/roles.enum.js';

/** Leave out the branch and role to invite a Head Office admin */
export class CreateInviteDto {
  @ApiProperty({ example: 'Muhammad Ali' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  full_name!: string;

  @ApiProperty({ example: 'ali@example.com' })
  @Trim()
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ example: 'branch-uuid' })
  @ValidateIf(
    ({ branch_id, branch_role }: CreateInviteDto) =>
      branch_id !== undefined || branch_role !== undefined,
  )
  @IsUUID()
  branch_id?: string;

  @ApiPropertyOptional({ enum: BranchRole })
  @ValidateIf(
    ({ branch_id, branch_role }: CreateInviteDto) =>
      branch_id !== undefined || branch_role !== undefined,
  )
  @IsEnum(BranchRole)
  branch_role?: BranchRole;
}

export class CheckInviteDto {
  @ApiProperty({ description: 'The last part of the link' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  token!: string;
}

export class AcceptInviteDto extends CheckInviteDto {
  // More than 72 are ignored by the hash
  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}

export class InviteLinkDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'For the link. It can not be read again later. null when they already have an account.',
  })
  token!: string | null;
}

export class InviteDetailsDto {
  @ApiProperty({ type: String, nullable: true }) full_name!: string | null;
  @ApiProperty() email!: string;
}
