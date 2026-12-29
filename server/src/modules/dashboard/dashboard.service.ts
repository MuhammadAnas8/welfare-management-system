import { Injectable } from '@nestjs/common';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { User } from '../users/interfaces/user.interface.js';
import { DashboardResponseDto } from './dto/dashboard-response.dto.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly permissionService: PermissionService,
  ) {}

  getStats(currentUser: User, branchId?: string) {
    return this.supabase.query<DashboardResponseDto>(
      this.supabase.service.rpc('get_dashboard_stats', {
        p_branch_ids: this.getBranchIds(currentUser, branchId),
      }),
    );
  }

  /** null means the whole organisation, so only HO admins may get it */
  private getBranchIds(currentUser: User, branchId?: string): string[] | null {
    if (branchId) {
      this.permissionService.checkBranchAccess(currentUser, branchId);
      return [branchId];
    }

    return this.permissionService.isGlobalAdmin(currentUser)
      ? null
      : this.permissionService.getAuthorizedBranches(currentUser);
  }
}
