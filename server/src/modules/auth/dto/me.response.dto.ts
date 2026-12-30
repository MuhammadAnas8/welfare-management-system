import { ApiProperty } from '@nestjs/swagger';
import { UserPermissionsDto } from './auth-response.dto.js';

export class UserBranchRoleDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  branch_id!: string;

  @ApiProperty()
  branch_role!: string;

  @ApiProperty()
  assigned_at!: Date;
}

export class MeResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  full_name!: string | null;

  @ApiProperty()
  email!: string;

  @ApiProperty()
  global_role!: string;

  @ApiProperty({ type: [UserBranchRoleDto] })
  branches!: UserBranchRoleDto[];

  @ApiProperty({ type: UserPermissionsDto })
  permissions!: UserPermissionsDto;
}
