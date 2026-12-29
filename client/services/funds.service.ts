import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { http } from "@/lib/api/http";
import type { FundsSetup, ReferenceRate } from "@/types/api/funds.types";

const { setup, openingBalance, rate: rateUrl } = API_ENDPOINTS.funds;

export const fundsService = {
  setup: () => http.get<FundsSetup>(setup),

  /** Leave out the branch for Head Office */
  setOpeningBalance: (input: { branch_id?: string; amount: number }) =>
    http.put<FundsSetup>(openingBalance, input),

  setReferenceRate: (currency: string, rate: number) =>
    http.put<ReferenceRate[]>(rateUrl(currency), { rate }),
};
