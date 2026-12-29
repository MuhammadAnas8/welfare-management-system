import type { CurrencyCode } from "@/types/api/donations.types";

/** Countries a branch can be in, and the currency each one starts with */
export const COUNTRY_CURRENCIES: Record<string, CurrencyCode> = {
  Pakistan: "PKR",
  "United Arab Emirates": "AED",
  "Saudi Arabia": "SAR",
  Kuwait: "KWD",
  Oman: "OMR",
  Qatar: "QAR",
  Bahrain: "BHD",
};
