import { Building2 } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted/30 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-8">
      <div className="mb-6 flex sm:mb-8 items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Building2 className="size-6" />
        </div>
        <div className="flex flex-col">
          <span className="text-xl font-bold tracking-tight text-foreground">
            Seri Welfare
          </span>
          <span className="text-xs text-muted-foreground">
            Management System
          </span>
        </div>
      </div>
      <div className="w-full max-w-md">{children}</div>
      <p className="mt-6 text-center text-balance sm:mt-8 text-xs text-muted-foreground">
        © {new Date().getFullYear()} Village Welfare Management System. All rights reserved.
      </p>
    </div>
  );
}
