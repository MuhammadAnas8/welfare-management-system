import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { statsService } from "@/services/stats.service";

/** The server only allows Head Office admins, so pass `enabled` accordingly. */
export function useHeadOfficeStats({ enabled = true } = {}) {
  return useQuery({
    queryKey: QUERY_KEYS.stats.headOffice,
    queryFn: statsService.headOffice,
    enabled,
  });
}

export function useBranchStats(branchId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.stats.branch(branchId),
    queryFn: () => statsService.branch(branchId),
    enabled: !!branchId,
  });
}
