import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../../common/decorators/trim.decorator.js';
import { GlobalRole } from '../enums/roles.enum.js';

/** Like IsOptional, but null is refused */
const CanLeaveOut = () =>
  ValidateIf((_dto: object, value: unknown) => value !== undefined);

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'Muhammad Ali', description: 'Full name of the user' })
  @CanLeaveOut()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  full_name?: string;

  @ApiPropertyOptional({ description: 'Status of the user' })
  @CanLeaveOut()
  @IsBoolean()
  is_active?: boolean;

  @ApiPropertyOptional({ enum: GlobalRole, example: GlobalRole.ADMIN, description: 'Global system role' })
  @CanLeaveOut()
  @IsEnum(GlobalRole)
  global_role?: GlobalRole;
}
