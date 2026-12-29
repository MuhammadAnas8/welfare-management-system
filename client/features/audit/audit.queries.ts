import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { auditService } from "@/services/audit.service";
import type { AuditLogListParams } from "@/types/api/audit.types";

export function useAuditLogs(params?: AuditLogListParams) {
  return useQuery({
    queryKey: QUERY_KEYS.auditLogs.list(params),
    queryFn: () => auditService.list(params),
    placeholderData: keepPreviousData,
    // Almost every change in the app adds an entry, so opening the page reloads it
    staleTime: 0,
  });
}
