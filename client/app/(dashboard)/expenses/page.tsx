import type { Metadata } from "next";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return <ComingSoon title="Expenses" description="Track expense requests and approvals." />;
}
