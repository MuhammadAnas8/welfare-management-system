import type { Metadata } from "next";

import { ComingSoon } from "@/components/shared/coming-soon";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return <ComingSoon title="Users" description="Manage users and their branch roles." />;
}
