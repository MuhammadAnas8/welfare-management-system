import type { Metadata } from "next";

import { DonorsView } from "@/features/donors/components/donors-view";

export const metadata: Metadata = { title: "Donors" };

export default function DonorsPage() {
  return <DonorsView />;
}
