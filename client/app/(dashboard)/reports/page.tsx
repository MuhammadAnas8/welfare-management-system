import { Suspense } from "react";
import type { Metadata } from "next";

import { LoadingState } from "@/components/shared/loading-state";
import { ReportsView } from "@/features/reports/components/reports-view";

export const metadata: Metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    // The choices are in the address, which isn't known when the page is built
    <Suspense fallback={<LoadingState />}>
      <ReportsView />
    </Suspense>
  );
}
