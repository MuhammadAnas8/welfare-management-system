import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { PaginationDto } from './pagination.dto.js';

/** Query parameters for paginated lists that can be filtered by branch */
export class BranchFilterDto extends PaginationDto {
  @ApiPropertyOptional({ example: 'branch-uuid' })
  @IsOptional()
  @IsUUID()
  branch_id?: string;
}
