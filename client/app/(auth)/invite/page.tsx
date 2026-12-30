import type { Metadata } from "next";

import { InviteForm } from "@/features/auth/components/invite-form";

export const metadata: Metadata = {
  title: "Choose your password",
  referrer: "no-referrer",
};

export default function InvitePage() {
  return <InviteForm />;
}
