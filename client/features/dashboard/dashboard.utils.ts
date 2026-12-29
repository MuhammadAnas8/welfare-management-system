import type { CurrencyFunds } from "@/types/api/stats.types";

/** Adds up amounts in PKR. Currencies without a rate yet are left out. */
export function estimatePkr<Funds extends { rate: number | null }>(
  currencies: Funds[],
  getAmount: (funds: Funds) => number
) {
  return currencies.reduce(
    (total, funds) => total + getAmount(funds) * (funds.rate ?? 0),
    0
  );
}

/** Currencies in use that are missing from the estimates */
export function getUnratedCurrencies(currencies: CurrencyFunds[]) {
  return currencies
    .filter(
      ({ rate, donated, received }) =>
        rate === null && (donated > 0 || received > 0)
    )
    .map(({ currency }) => currency);
}
