import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { fundsService } from "@/services/funds.service";

export function useFundsSetup() {
  return useQuery({
    queryKey: QUERY_KEYS.fundsSetup,
    queryFn: fundsService.setup,
  });
}

/** Both change the balances or the estimates */
function useInvalidateFunds() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.fundsSetup }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats.all }),
    ]);
}

export function useSetOpeningBalance() {
  return useMutation({
    mutationFn: fundsService.setOpeningBalance,
    meta: { successMessage: "Opening balance saved" },
    onSuccess: useInvalidateFunds(),
  });
}

export function useSetReferenceRate() {
  return useMutation({
    mutationFn: ({ currency, rate }: { currency: string; rate: number }) =>
      fundsService.setReferenceRate(currency, rate),
    meta: { successMessage: "Rate saved" },
    onSuccess: useInvalidateFunds(),
  });
}
