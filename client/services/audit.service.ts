import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type { AuditLog, AuditLogListParams } from "@/types/api/audit.types";

export const auditService = {
  list: (params?: AuditLogListParams) =>
    http.getPage<AuditLog>(API_ENDPOINTS.auditLogs, params),
};
