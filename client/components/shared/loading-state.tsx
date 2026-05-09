import { Skeleton } from "@/components/ui/skeleton";

interface LoadingStateProps {
  rows?: number;
  variant?: "cards" | "table";
}

export function LoadingState({
  rows = 4,
  variant = "cards",
}: LoadingStateProps) {
  if (variant === "table") {
    return (
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <Skeleton className="h-5 w-40 rounded-md" />
        </div>

        <div className="divide-y divide-border">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between px-4 py-5"
            >
              <div className="space-y-2">
                <Skeleton className="h-4 w-40 rounded-md" />

                <Skeleton className="h-3 w-24 rounded-md" />
              </div>

              <Skeleton className="h-8 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              <Skeleton className="h-4 w-28 rounded-md" />

              <Skeleton className="h-9 w-32 rounded-lg" />
            </div>

            <Skeleton className="size-14 rounded-2xl" />
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
            <Skeleton className="h-4 w-24 rounded-md" />

            <Skeleton className="h-2 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}