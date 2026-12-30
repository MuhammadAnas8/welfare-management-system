import type { CurrencyCode } from "@/types/api/donations.types";

const DIAL_CODES: Partial<Record<CurrencyCode, string>> = {
  AED: "971",
  BHD: "973",
  KWD: "965",
  OMR: "968",
  PKR: "92",
  QAR: "974",
  SAR: "966",
  USD: "1",
};

/** WhatsApp needs the country in front: 0300 1234567 is 923001234567 */
export function toWhatsAppNumber(phone: string, currency: CurrencyCode) {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);

  const dialCode = DIAL_CODES[currency] ?? "";
  const hasDialCode = digits.startsWith(dialCode) && digits.length > 10;
  return hasDialCode ? digits : dialCode + digits.replace(/^0/, "");
}

/** Opens WhatsApp with the text ready. Without a number, the user picks a chat. */
export const getWhatsAppUrl = (text: string, number = "") =>
  `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
