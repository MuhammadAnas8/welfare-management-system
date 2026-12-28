import { Skeleton } from "@/components/ui/skeleton";

interface LoadingStateProps {
  rows?: number;
  variant?: "cards" | "table";
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center justify-between p-4 md:px-5">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-6 w-20" />
        </div>
      ))}
    </div>
  );
}

export function LoadingState({ rows = 4, variant = "cards" }: LoadingStateProps) {
  if (variant === "table") {
    return (
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <LoadingRows rows={rows} />
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4"
      role="status"
      aria-label="Loading"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4 lg:p-5"
        >
          <Skeleton className="h-4 w-20 sm:w-28" />
          <Skeleton className="h-7 w-full max-w-36" />
        </div>
      ))}
    </div>
  );
}
