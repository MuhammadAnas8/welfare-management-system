import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { statsService } from "@/services/stats.service";

/** Leave out the branch to cover every branch the user can view. */
export function useDashboardStats(branchId?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.stats.dashboard(branchId),
    queryFn: () => statsService.dashboard(branchId),
    placeholderData: keepPreviousData,
  });
}
