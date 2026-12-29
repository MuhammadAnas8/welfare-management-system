import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import type { PaginationParams } from "@/lib/api/response";
import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { branchesService } from "@/services/branches.service";
import type { UpdateBranchInput } from "@/types/api/branches.types";

export function useBranches(params?: PaginationParams) {
  return useQuery({
    queryKey: QUERY_KEYS.branches.list(params),
    queryFn: () => branchesService.list(params),
    placeholderData: keepPreviousData,
  });
}

/** Every branch, for dropdowns and filters. 100 is the most the server returns. */
export function useAllBranches() {
  const params = { limit: 100 };

  return useQuery({
    queryKey: QUERY_KEYS.branches.list(params),
    queryFn: () => branchesService.list(params),
    staleTime: 5 * 60_000,
    select: (response) => response.data,
  });
}

export function useBranch(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.branches.detail(id),
    queryFn: () => branchesService.get(id),
    enabled: !!id,
  });
}

/** Other lists show branch names, and the stats show each branch's money. */
function useInvalidateBranches() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all(
      [
        QUERY_KEYS.branches.all,
        QUERY_KEYS.stats.all,
        QUERY_KEYS.donations.all,
        QUERY_KEYS.expenses.all,
        QUERY_KEYS.transfers.all,
        QUERY_KEYS.users.all,
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey }))
    );
}

export function useCreateBranch() {
  return useMutation({
    mutationFn: branchesService.create,
    meta: { successMessage: "Branch created" },
    onSuccess: useInvalidateBranches(),
  });
}

export function useUpdateBranch() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateBranchInput }) =>
      branchesService.update(id, input),
    meta: { successMessage: "Branch updated" },
    onSuccess: useInvalidateBranches(),
  });
}
