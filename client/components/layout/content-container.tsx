export function ContentContainer({ children }: { children: React.ReactNode }) {
  return (
    // The bottom space on phones clears the tab bar, and the floating button if there is one
    <div className="flex-1 max-md:pb-[calc(4rem+env(safe-area-inset-bottom))] max-md:has-data-[slot=floating-action]:pb-[calc(9.5rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto w-full max-w-7xl p-4 md:p-6 lg:p-8">{children}</div>
    </div>
  );
}
