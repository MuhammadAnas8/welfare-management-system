import { ForbiddenException, Injectable } from '@nestjs/common';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { BranchRole } from '../users/enums/roles.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  ReportQueryDto,
  ReportRecordsQueryDto,
} from './dto/report-query.dto.js';
import {
  ReportFiguresDto,
  ReportRecordsResponseDto,
  ReportResponseDto,
} from './dto/report-response.dto.js';
import { getReportPeriod } from './report-period.js';

/** A longer PDF takes too long to make on a phone */
const RECORDS_LIMIT = 500;

@Injectable()
export class ReportsService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly permissionService: PermissionService,
  ) {}

  async getReport(
    currentUser: User,
    query: ReportQueryDto,
  ): Promise<ReportResponseDto> {
    const branchIds = this.getBranchIds(currentUser, query.branch_id);
    const { from, to, previous_from, is_complete } = getReportPeriod(
      query.type,
      query.year,
      query.period,
    );

    const figures = await this.supabase.query<ReportFiguresDto>(
      this.supabase.service.rpc('get_report', {
        p_branch_ids: branchIds,
        p_from: from,
        p_to: to,
        p_previous_from: previous_from,
      }),
    );
    return { period: { from, to, is_complete }, ...figures };
  }

  async getRecords(
    currentUser: User,
    query: ReportRecordsQueryDto,
  ): Promise<ReportRecordsResponseDto> {
    const branchIds = this.getBranchIds(currentUser, query.branch_id);
    const { from, to } = getReportPeriod(query.type, query.year, query.period);

    const { total, donations, expenses } = await this.supabase.query<
      Pick<ReportRecordsResponseDto, 'total' | 'donations' | 'expenses'>
    >(
      this.supabase.service.rpc('get_report_records', {
        p_branch_ids: branchIds,
        p_from: from,
        p_to: to,
        p_limit: RECORDS_LIMIT,
      }),
    );

    return {
      total,
      limit: RECORDS_LIMIT,
      is_too_long: total > RECORDS_LIMIT,
      // undefined is left out of the response
      donations: query.include_donors
        ? donations
        : donations.map((donation) => ({ ...donation, donor_name: undefined })),
      expenses,
    };
  }

  /**
   * null means the whole organisation, so only HO admins may get it. Everyone
   * else gets the branches they are an admin of, not those they can only view.
   */
  private getBranchIds(currentUser: User, branchId?: string): string[] | null {
    if (branchId) {
      this.permissionService.checkBranchAccess(currentUser, branchId, [
        BranchRole.ADMIN,
      ]);
      return [branchId];
    }
    if (this.permissionService.isGlobalAdmin(currentUser)) return null;

    const managed = this.permissionService.getAuthorizedBranches(
      currentUser,
      BranchRole.ADMIN,
    );
    if (managed.length === 0) {
      throw new ForbiddenException('Only admins can open reports');
    }
    return managed;
  }
}
