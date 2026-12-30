/**
 * Invalidate `all` to refresh every list and detail of a resource.
 */
function resourceKeys<Resource extends string>(resource: Resource) {
  return {
    all: [resource] as const,
    list: (params: object = {}) =>
      [resource, "list", params] as const,
    detail: (id: string) => [resource, "detail", id] as const,
  };
}

export const QUERY_KEYS = {
  auth: {
    me: ["auth", "me"] as const,
    invite: (token: string) => ["auth", "invite", token] as const,
  },
  branches: resourceKeys("branches"),
  users: resourceKeys("users"),
  donors: resourceKeys("donors"),
  donations: resourceKeys("donations"),
  currencies: ["currencies"] as const,
  transfers: resourceKeys("transfers"),
  expenses: resourceKeys("expenses"),
  auditLogs: resourceKeys("audit-logs"),
  fundsSetup: ["funds-setup"] as const,
  stats: {
    all: ["stats"] as const,
    dashboard: (branchId?: string) =>
      ["stats", "dashboard", branchId ?? "all"] as const,
    report: (params: object) => ["stats", "report", params] as const,
    reportRecords: (params: object) =>
      ["stats", "report-records", params] as const,
  },
  /** Made on the device from the report, so only a new report changes it */
  reportPdf: (input: object | null) => ["report-pdf", input] as const,
};
