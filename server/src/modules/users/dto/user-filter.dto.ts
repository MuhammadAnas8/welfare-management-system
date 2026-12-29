import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { BranchFilterDto } from '../../../common/dto/branch-filter.dto.js';

export enum UserAccess {
  /** Active, but with no branch and no Head Office role */
  NONE = 'none',
  INACTIVE = 'inactive',
}

export class UserFilterDto extends BranchFilterDto {
  @ApiPropertyOptional({ description: 'Part of a name or email' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: UserAccess })
  @IsOptional()
  @IsEnum(UserAccess)
  access?: UserAccess;
}
