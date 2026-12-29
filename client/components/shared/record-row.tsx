import { cn } from "@/lib/utils";

interface RecordRowProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Main figure, such as an amount */
  value?: React.ReactNode;
  /** Under the value, such as a status badge */
  badge?: React.ReactNode;
  onClick?: () => void;
}

/** Compact two-line row for a record on phones. Tap it to open the details. */
export function RecordRow({
  title,
  subtitle,
  value,
  badge,
  onClick,
}: RecordRowProps) {
  const Comp = onClick ? "button" : "div";

  return (
    <Comp
      {...(onClick && { type: "button", onClick })}
      className={cn(
        "flex min-h-16 w-full items-center justify-between gap-3 px-4 py-3 text-left md:px-5",
        onClick &&
          "outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-muted"
      )}
    >
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="line-clamp-2 text-sm font-semibold break-words">
          {title}
        </span>
        {subtitle && (
          <span className="line-clamp-2 text-xs text-muted-foreground">
            {subtitle}
          </span>
        )}
      </span>
      <span className="flex max-w-[55%] shrink-0 flex-col items-end gap-1 text-right">
        {value && (
          <span className="text-sm font-semibold break-words tabular-nums">
            {value}
          </span>
        )}
        {badge}
      </span>
    </Comp>
  );
}
