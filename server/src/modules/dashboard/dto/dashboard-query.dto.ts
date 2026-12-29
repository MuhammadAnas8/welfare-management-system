import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class DashboardQueryDto {
  @ApiPropertyOptional({
    example: 'branch-uuid',
    description: 'Leave out for every branch the user can view',
  })
  @IsOptional()
  @IsUUID()
  branch_id?: string;
}
