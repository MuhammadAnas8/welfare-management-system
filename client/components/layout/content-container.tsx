export function ContentContainer({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex-1">
      <div className="mx-auto w-full max-w-7xl p-4 md:p-8">{children}</div>
    </main>
  );
}
