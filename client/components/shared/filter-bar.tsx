/** Filters under a list's search: two in a row on phones, one row on larger screens. */
export function FilterBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-2 *:min-w-0 max-md:*:last:odd:col-span-2 md:flex md:shrink-0 md:flex-wrap">
      {children}
    </div>
  );
}
