import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type { DashboardStats } from "@/types/api/stats.types";

export const statsService = {
  /** Leave out the branch to cover every branch the user can view */
  dashboard: (branchId?: string) =>
    http.get<DashboardStats>(API_ENDPOINTS.dashboard, { branch_id: branchId }),
};
