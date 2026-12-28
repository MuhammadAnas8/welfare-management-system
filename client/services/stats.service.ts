import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type { BranchStats, HeadOfficeStats } from "@/types/api/stats.types";

export const statsService = {
  /** Head Office admins only */
  headOffice: () => http.get<HeadOfficeStats>(API_ENDPOINTS.stats.headOffice),

  branch: (branchId: string) =>
    http.get<BranchStats>(API_ENDPOINTS.stats.branch(branchId)),
};
