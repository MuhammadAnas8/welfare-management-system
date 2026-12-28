import type { Metadata } from "next";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = { title: "Branches" };

export default function BranchesPage() {
  return <ComingSoon title="Branches" description="Manage welfare branches and their details." />;
}
