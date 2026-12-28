import type { Metadata } from "next";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = { title: "Donations" };

export default function DonationsPage() {
  return <ComingSoon title="Donations" description="Record and review donations." />;
}
