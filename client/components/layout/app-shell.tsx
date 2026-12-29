import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";
import { ContentContainer } from "./content-container";
import { MobileTabBar } from "./mobile-tab-bar";
import { SessionGuard } from "./session-guard";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0">
        <AppHeader />
        <ContentContainer>
          <SessionGuard>{children}</SessionGuard>
        </ContentContainer>
        <MobileTabBar />
      </SidebarInset>
    </SidebarProvider>
  );
}
