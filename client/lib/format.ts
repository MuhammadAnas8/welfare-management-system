const LOCALE = "en-PK";

const THREE_DECIMAL_CURRENCIES = ["BHD", "KWD", "OMR"];

/** Whole amounts have no decimals: Rs 1,500 but Rs 1,500.50 */
export function formatCurrency(amount: number, currency = "PKR") {
  // Set explicitly because Intl rounds PKR to whole rupees by default
  const decimals = THREE_DECIMAL_CURRENCIES.includes(currency) ? 3 : 2;

  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat(LOCALE).format(value);
}

export function formatDate(date: string | null | undefined) {
  if (!date) return "—";

  return new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium" }).format(
    new Date(date)
  );
}
