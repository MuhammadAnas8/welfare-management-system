import { Suspense } from "react";
import type { Metadata } from "next";

import { LoadingState } from "@/components/shared/loading-state";
import { ExpensesView } from "@/features/expenses/components/expenses-view";

export const metadata: Metadata = { title: "Expenses" };

export default function ExpensesPage() {
  return (
    // The dashboard links to a status, which isn't known when the page is built
    <Suspense fallback={<LoadingState />}>
      <ExpensesView />
    </Suspense>
  );
}
