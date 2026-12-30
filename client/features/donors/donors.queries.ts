import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { donorsService } from "@/services/donors.service";
import type {
  DonorListParams,
  UpdateDonorInput,
} from "@/types/api/donors.types";

export function useDonors(params: DonorListParams, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.donors.list(params),
    queryFn: () => donorsService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useDonor(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.donors.detail(id),
    queryFn: () => donorsService.get(id),
  });
}

/** Donations show the donor's name */
function useInvalidateDonors() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.donors.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.donations.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats.all }),
    ]);
}

export function useCreateDonor() {
  return useMutation({
    mutationFn: donorsService.create,
    meta: { successMessage: "Donor added" },
    onSuccess: useInvalidateDonors(),
  });
}

export function useUpdateDonor() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateDonorInput }) =>
      donorsService.update(id, input),
    meta: { successMessage: "Donor saved" },
    onSuccess: useInvalidateDonors(),
  });
}
