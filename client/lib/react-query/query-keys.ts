import type { PaginationParams } from "@/lib/api/response";

/**
 * Invalidate `all` to refresh every list and detail of a resource.
 */
function resourceKeys<Resource extends string>(resource: Resource) {
  return {
    all: [resource] as const,
    list: (params: PaginationParams & Record<string, unknown> = {}) =>
      [resource, "list", params] as const,
    detail: (id: string) => [resource, "detail", id] as const,
  };
}

export const QUERY_KEYS = {
  auth: {
    me: ["auth", "me"] as const,
  },
  branches: resourceKeys("branches"),
  users: resourceKeys("users"),
  donations: resourceKeys("donations"),
  transfers: resourceKeys("transfers"),
  expenses: resourceKeys("expenses"),
  stats: {
    all: ["stats"] as const,
    headOffice: ["stats", "head-office"] as const,
    branch: (branchId: string) => ["stats", "branch", branchId] as const,
  },
};
