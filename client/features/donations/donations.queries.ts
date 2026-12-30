import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { donationsService } from "@/services/donations.service";
import type {
  DonationListParams,
  UpdateDonationInput,
} from "@/types/api/donations.types";

export function useDonations(params?: DonationListParams) {
  return useQuery({
    queryKey: QUERY_KEYS.donations.list(params),
    queryFn: () => donationsService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useDonation(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.donations.detail(id),
    queryFn: () => donationsService.get(id),
    enabled: !!id,
  });
}

export function useCurrencies() {
  return useQuery({
    queryKey: QUERY_KEYS.currencies,
    queryFn: donationsService.currencies,
    staleTime: Infinity,
  });
}

/** Donations change the balances, and until when a donor has paid. */
function useInvalidateDonations() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.donations.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.donors.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats.all }),
    ]);
}

export function useCreateDonation() {
  return useMutation({
    mutationFn: donationsService.create,
    meta: { successMessage: "Donation recorded" },
    onSuccess: useInvalidateDonations(),
  });
}

export function useUpdateDonation() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateDonationInput }) =>
      donationsService.update(id, input),
    meta: { successMessage: "Donation updated" },
    onSuccess: useInvalidateDonations(),
  });
}

export function useVoidDonation() {
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      donationsService.void(id, reason),
    meta: { successMessage: "Donation voided" },
    onSuccess: useInvalidateDonations(),
  });
}
