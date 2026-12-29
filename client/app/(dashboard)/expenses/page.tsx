import { Receipt } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export default function ExpensesPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Expenses" description="Track expense requests and approvals." />
      <EmptyState
        icon={Receipt}
        title="Coming soon"
        description="This section is still being built."
      />
    </div>
  );
}
