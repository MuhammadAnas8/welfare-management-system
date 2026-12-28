import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  BranchStats,
  DashboardStats,
  HeadOfficeStats,
} from "@/types/api/stats.types";

export const statsService = {
  /** Leave out the branch to cover every branch the user can view */
  dashboard: (branchId?: string) =>
    http.get<DashboardStats>(API_ENDPOINTS.stats.dashboard, {
      branch_id: branchId,
    }),

  /** Head Office admins only */
  headOffice: () => http.get<HeadOfficeStats>(API_ENDPOINTS.stats.headOffice),

  branch: (branchId: string) =>
    http.get<BranchStats>(API_ENDPOINTS.stats.branch(branchId)),
};
