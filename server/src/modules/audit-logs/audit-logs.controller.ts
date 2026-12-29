import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.gurad.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { GlobalRole } from '../users/enums/roles.enum.js';
import { AuditLogsService } from './audit-logs.service.js';
import { AuditLogFilterDto } from './dto/audit-log-filter.dto.js';
import { AuditLogResponseDto } from './dto/audit-log-response.dto.js';

/** Read only: nothing in the API can change or delete an entry */
@ApiTags('Audit logs')
@ApiBearerAuth()
@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles({ global: [GlobalRole.SUPER_ADMIN, GlobalRole.ADMIN] })
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @ApiOperation({ summary: 'Get who changed what, newest first (Admin only)' })
  @ApiOkResponse({ type: [AuditLogResponseDto] })
  @Get()
  findAll(@Query() filter: AuditLogFilterDto) {
    return this.auditLogsService.findAll(filter);
  }
}
