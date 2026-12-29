import type { Metadata } from "next";

import { FundsView } from "@/features/funds/components/funds-view";

export const metadata: Metadata = { title: "Balances & Rates" };

export default function FundsPage() {
  return <FundsView />;
}
