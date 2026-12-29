"use client";

import * as React from "react";
import { Bell, Search, Menu } from "lucide-react";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { AppSidebar } from "./app-sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider>
        <AppSidebar />

        <SidebarInset className="flex flex-col bg-background">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="flex" />
              
              <div className="hidden h-6 w-px bg-border md:block" />
              
              <div className="hidden md:flex flex-col">
                <h1 className="text-sm font-bold tracking-tight text-foreground">
                  Village Welfare Management
                </h1>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Operational Dashboard
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative hidden w-64 md:block">
                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search operations..."
                  className="h-9 w-full rounded-lg bg-muted/50 pl-9 pr-4 text-xs transition-all focus:bg-background focus:ring-1"
                />
              </div>

              <Button variant="ghost" size="icon-sm" className="relative text-muted-foreground hover:text-foreground">
                <Bell className="size-5" />
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
              </Button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
              {children}
            </div>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
