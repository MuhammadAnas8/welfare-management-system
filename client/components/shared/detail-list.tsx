interface DetailListProps {
  items: { label: string; value: React.ReactNode }[];
}

/** Label and value pairs for a record's details. */
export function DetailList({ items }: DetailListProps) {
  return (
    <dl className="divide-y divide-border">
      {items.map(({ label, value }) => (
        <div
          key={label}
          className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm"
        >
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
