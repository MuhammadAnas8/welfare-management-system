import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api/error";

import { EmptyState } from "./empty-state";

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  plain?: boolean;
}

export function ErrorState({ error, onRetry, plain }: ErrorStateProps) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title="Couldn't load this"
      description={getApiErrorMessage(error)}
      plain={plain}
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    />
  );
}
