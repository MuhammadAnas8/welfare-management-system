import { Suspense } from "react";
import type { Metadata } from "next";

import { LoadingState } from "@/components/shared/loading-state";
import { TransfersView } from "@/features/transfers/components/transfers-view";

export const metadata: Metadata = { title: "Transfers" };

export default function TransfersPage() {
  return (
    // The dashboard links to a status, which isn't known when the page is built
    <Suspense fallback={<LoadingState />}>
      <TransfersView />
    </Suspense>
  );
}
