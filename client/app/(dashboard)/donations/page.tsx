import type { Metadata } from "next";

import { DonationsView } from "@/features/donations/components/donations-view";

export const metadata: Metadata = { title: "Donations" };

export default function DonationsPage() {
  return <DonationsView />;
}
