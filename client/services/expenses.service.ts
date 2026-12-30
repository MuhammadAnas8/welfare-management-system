import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type {
  CreateExpenseInput,
  Expense,
  ExpenseListParams,
  UpdateExpenseInput,
} from "@/types/api/expenses.types";

const urls = API_ENDPOINTS.expenses;

export const expensesService = {
  list: (params?: ExpenseListParams) =>
    http.getPage<Expense>(urls.list, params),

  get: (id: string) => http.get<Expense>(urls.detail(id)),

  /** Approved, pending or draft, depending on the user's role and the fund source */
  create: (input: CreateExpenseInput) => http.post<Expense>(urls.list, input),

  /** Drafts, and approved expenses for 7 days */
  update: (id: string, input: UpdateExpenseInput) =>
    http.patch<Expense>(urls.detail(id), input),

  /** Draft with local funds -> approved, by a branch admin */
  approveLocal: (id: string) => http.post<Expense>(urls.approveLocal(id)),

  /** Draft with HO funds -> pending, by a branch admin */
  requestHo: (id: string) => http.post<Expense>(urls.requestHo(id)),

  /** Pending -> approved, by a Head Office admin */
  approveHo: (id: string) => http.post<Expense>(urls.approveHo(id)),

  /** Pending -> rejected, by a Head Office admin */
  reject: (id: string, reason: string) =>
    http.post<Expense>(urls.reject(id), { reason }),

  void: (id: string, reason: string) =>
    http.post<Expense>(urls.void(id), { reason }),
};
