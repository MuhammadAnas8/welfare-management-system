import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsUUID, ValidateIf } from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator.js';
import { BranchRole } from '../enums/roles.enum.js';

/** Send either `user_id` or `email` */
export class AssignUserRoleDto {
  @ApiPropertyOptional({
    example: 'user-uuid',
    description: 'Gives or changes the role of a known user',
  })
  @ValidateIf(
    (dto: AssignUserRoleDto) =>
      dto.user_id !== undefined || dto.email === undefined,
  )
  @IsUUID()
  user_id?: string;

  @ApiPropertyOptional({
    example: 'ali@example.com',
    description: 'Adds someone who is not in the branch yet',
  })
  @ValidateIf((dto: AssignUserRoleDto) => dto.email !== undefined)
  @Trim()
  @IsEmail()
  email?: string;

  @ApiProperty({ example: 'branch-uuid', description: 'The UUID of the branch' })
  @IsUUID()
  branch_id!: string;

  @ApiProperty({ enum: BranchRole, example: BranchRole.ADMIN, description: 'The role to assign in the branch' })
  @IsEnum(BranchRole)
  branch_role!: BranchRole;
}
