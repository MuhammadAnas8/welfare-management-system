import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { transfersService } from "@/services/transfers.service";
import type { TransferListParams } from "@/types/api/transfers.types";

export function useTransfers(params?: TransferListParams) {
  return useQuery({
    queryKey: QUERY_KEYS.transfers.list(params),
    queryFn: () => transfersService.list(params),
    placeholderData: keepPreviousData,
  });
}

/** Transfers change the balances, so stats are refreshed too. */
function useInvalidateTransfers() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transfers.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats.all }),
    ]);
}

export function useCreateTransfer() {
  return useMutation({
    mutationFn: transfersService.create,
    meta: { successMessage: "Transfer submitted" },
    onSuccess: useInvalidateTransfers(),
  });
}

export function useConfirmTransfer() {
  return useMutation({
    mutationFn: ({ id, receivedPkr }: { id: string; receivedPkr: number }) =>
      transfersService.confirm(id, receivedPkr),
    meta: { successMessage: "Transfer confirmed" },
    onSuccess: useInvalidateTransfers(),
  });
}
