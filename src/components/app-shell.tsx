"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { TopBar } from "@/components/top-bar";
import { BottomNavigation } from "@/components/bottom-navigation";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isMobile = pathname.split("/").length <= 2;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopBar />

      {isMobile ? (
        <main
          id="main-content"
          className="flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6"
        >
          {children}
        </main>
      ) : (
        <main
          id="main-content"
          className="flex-1 px-6 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:px-8"
        >
          <div className="mx-auto flex w-full max-w-7xl gap-6">
            <div className="hidden lg:block">
              <Sidebar />
            </div>

            <div className="min-w-0 flex-1 space-y-6">{children}</div>
          </div>
        </main>
      )}

      <BottomNavigation />
    </div>
  );
}
