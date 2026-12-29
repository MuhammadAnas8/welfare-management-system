import type { Metadata } from "next";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return <ComingSoon title="Profile" description="Your account details." />;
}
