import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { transfersService } from "@/services/transfers.service";
import type {
  AssignTransferInput,
  CorrectTransferInput,
  TransferListParams,
} from "@/types/api/transfers.types";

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

export function useSendTransfer() {
  return useMutation({
    mutationFn: transfersService.send,
    meta: { successMessage: "Money sent" },
    onSuccess: useInvalidateTransfers(),
  });
}

export function useRequestTransfer() {
  return useMutation({
    mutationFn: transfersService.request,
    meta: { successMessage: "Request sent to Head Office" },
    onSuccess: useInvalidateTransfers(),
  });
}

export function useAssignTransfer() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AssignTransferInput }) =>
      transfersService.assign(id, input),
    meta: { successMessage: "Money sent" },
    onSuccess: useInvalidateTransfers(),
  });
}

export function useReceiveTransfer() {
  return useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      transfersService.receive(id, amount),
    meta: { successMessage: "Money received" },
    onSuccess: useInvalidateTransfers(),
  });
}

export function useCorrectTransfer() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CorrectTransferInput }) =>
      transfersService.correct(id, input),
    meta: { successMessage: "Transfer corrected" },
    onSuccess: useInvalidateTransfers(),
  });
}

export function useUndoReceiveTransfer() {
  return useMutation({
    mutationFn: transfersService.undoReceive,
    meta: { successMessage: "The money is marked as on the way again" },
    onSuccess: useInvalidateTransfers(),
  });
}

export function useRejectTransfer() {
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      transfersService.reject(id, reason),
    meta: { successMessage: "Transfer rejected" },
    onSuccess: useInvalidateTransfers(),
  });
}
