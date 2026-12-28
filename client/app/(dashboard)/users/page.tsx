import { Users } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export default function UsersPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="Manage users and their branch roles." />
      <EmptyState
        icon={Users}
        title="Coming soon"
        description="This section is still being built."
      />
    </div>
  );
}
