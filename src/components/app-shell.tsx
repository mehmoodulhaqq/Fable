"use client";

import type { ReactNode } from "react";

import { TopBar } from "@/components/top-bar";
import { BottomNavigation } from "@/components/bottom-navigation";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar />
      <main
        id="main-content"
        className="flex-1 px-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-5 lg:px-8 lg:pb-8"
      >
        <div className="mx-auto flex w-full max-w-7xl min-w-0 gap-6">
          <div className="hidden lg:block">
            <Sidebar />
          </div>
          <div className="min-w-0 flex-1 space-y-5">{children}</div>
        </div>
      </main>
      <BottomNavigation />
    </div>
  );
}
