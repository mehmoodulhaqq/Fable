
"use client";

import type { ReactNode } from "react";

import { TopBar } from "@/components/top-bar";
import { BottomNavigation } from "@/components/bottom-navigation";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-background">
      <TopBar />

      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-[250px] shrink-0 border-r border-border/60 bg-background lg:block">
          <div className="sticky top-0 h-[calc(100dvh-0px)] overflow-y-auto px-4 py-6">
            <Sidebar />
          </div>
        </aside>

        {/* Main content */}
        <main
          id="main-content"
          className="min-w-0 flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 sm:pb-8 sm:pt-6"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile navigation */}
      <BottomNavigation />
    </div>
  );
}
