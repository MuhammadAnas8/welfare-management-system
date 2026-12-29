import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { QUERY_KEYS } from "@/lib/react-query/query-keys";
import { expensesService } from "@/services/expenses.service";
import type {
  Expense,
  ExpenseListParams,
  ExpenseStatus,
  UpdateExpenseInput,
} from "@/types/api/expenses.types";

/** How far the server took a new expense */
const CREATED_MESSAGES: Record<ExpenseStatus, string> = {
  draft: "Expense submitted for approval",
  pending: "Sent to Head Office for approval",
  approved: "Expense approved",
  rejected: "Expense saved",
};

export function useExpenses(params?: ExpenseListParams) {
  return useQuery({
    queryKey: QUERY_KEYS.expenses.list(params),
    queryFn: () => expensesService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useExpense(id: string) {
  return useQuery({
    queryKey: QUERY_KEYS.expenses.detail(id),
    queryFn: () => expensesService.get(id),
    enabled: !!id,
  });
}

/** Expenses change the balances, so stats are refreshed too. */
function useInvalidateExpenses() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.expenses.all }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.stats.all }),
    ]);
}

export function useCreateExpense() {
  return useMutation({
    mutationFn: expensesService.create,
    meta: {
      successMessage: (expense) =>
        CREATED_MESSAGES[(expense as Expense).status],
    },
    onSuccess: useInvalidateExpenses(),
  });
}

export function useUpdateExpense() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateExpenseInput }) =>
      expensesService.update(id, input),
    meta: { successMessage: "Expense updated" },
    onSuccess: useInvalidateExpenses(),
  });
}

export function useApproveLocalExpense() {
  return useMutation({
    mutationFn: expensesService.approveLocal,
    meta: { successMessage: "Expense approved" },
    onSuccess: useInvalidateExpenses(),
  });
}

export function useRequestHoFunds() {
  return useMutation({
    mutationFn: expensesService.requestHo,
    meta: { successMessage: "Sent to Head Office for approval" },
    onSuccess: useInvalidateExpenses(),
  });
}

export function useApproveHoExpense() {
  return useMutation({
    mutationFn: expensesService.approveHo,
    meta: { successMessage: "Expense approved" },
    onSuccess: useInvalidateExpenses(),
  });
}

export function useRejectExpense() {
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      expensesService.reject(id, reason),
    meta: { successMessage: "Expense rejected" },
    onSuccess: useInvalidateExpenses(),
  });
}

export function useVoidExpense() {
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      expensesService.void(id, reason),
    meta: { successMessage: "Expense voided" },
    onSuccess: useInvalidateExpenses(),
  });
}
