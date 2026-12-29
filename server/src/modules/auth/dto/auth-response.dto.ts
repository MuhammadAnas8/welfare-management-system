import { ApiProperty } from '@nestjs/swagger';
import { UserBranchRoleDto } from './me.response.dto.js';

export class UserPermissionsDto {
  @ApiProperty()
  can_manage_users!: boolean;

  @ApiProperty()
  can_manage_branches!: boolean;

  @ApiProperty()
  can_approve_expenses!: boolean;

  @ApiProperty()
  can_view_all_branches!: boolean;

  @ApiProperty()
  can_generate_reports!: boolean;

  @ApiProperty()
  can_void_records!: boolean;

  @ApiProperty()
  can_create_records!: boolean;
}

export class AuthResponseDto {
  @ApiProperty({ required: false })
  message?: string;

  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ required: false })
  name?: string;

  @ApiProperty()
  global_role!: string;

  @ApiProperty({ type: [UserBranchRoleDto] })
  branches!: UserBranchRoleDto[];

  @ApiProperty({ required: false })
  accessToken?: string;

  @ApiProperty({ required: false })
  refreshToken?: string;

  @ApiProperty({ required: false })
  expiresAt?: number;

  @ApiProperty({ type: UserPermissionsDto })
  permissions!: UserPermissionsDto;
}
