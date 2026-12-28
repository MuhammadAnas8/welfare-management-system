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

export function useCreateBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: branchesService.create,
    meta: { successMessage: "Branch created" },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.branches.all }),
  });
}

export function useUpdateBranch() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateBranchInput }) =>
      branchesService.update(id, input),
    meta: { successMessage: "Branch updated" },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.branches.all }),
  });
}
