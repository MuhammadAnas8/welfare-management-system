import { Building2 } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export default function BranchesPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Branches" description="Manage welfare branches and their details." />
      <EmptyState
        icon={Building2}
        title="Coming soon"
        description="This section is still being built."
      />
    </div>
  );
}
