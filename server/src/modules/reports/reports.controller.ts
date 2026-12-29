import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.gurad.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  ReportQueryDto,
  ReportRecordsQueryDto,
} from './dto/report-query.dto.js';
import {
  ReportRecordsResponseDto,
  ReportResponseDto,
} from './dto/report-response.dto.js';
import { ReportsService } from './reports.service.js';

/** ReportsService checks access, because it depends on the branch */
@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @ApiOperation({
    summary: 'Get the report of a month, quarter or year (admins only)',
  })
  @ApiOkResponse({ type: ReportResponseDto })
  @Get()
  getReport(
    @CurrentUser() currentUser: User,
    @Query() query: ReportQueryDto,
  ): Promise<ReportResponseDto> {
    return this.reportsService.getReport(currentUser, query);
  }

  @ApiOperation({
    summary: 'Get every donation and expense in a report (admins only)',
  })
  @ApiOkResponse({ type: ReportRecordsResponseDto })
  @Get('records')
  getRecords(
    @CurrentUser() currentUser: User,
    @Query() query: ReportRecordsQueryDto,
  ): Promise<ReportRecordsResponseDto> {
    return this.reportsService.getRecords(currentUser, query);
  }
}
