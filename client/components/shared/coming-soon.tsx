import { Construction } from "lucide-react";

import { EmptyState } from "./empty-state";
import { PageHeader } from "./page-header";

interface ComingSoonProps {
  title: string;
  description?: string;
}

/** Placeholder for a page that isn't built yet. */
export function ComingSoon({ title, description }: ComingSoonProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <EmptyState
        icon={Construction}
        title="Coming soon"
        description="This section is still being built."
      />
    </div>
  );
}
