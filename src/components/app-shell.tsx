
"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { BottomNavigation } from "@/components/bottom-navigation";
import { TopBar } from "@/components/top-bar";
import { Sidebar } from "@/components/sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const isMyCharactersRoute = pathname === "/characters/my";

  const isCharacterWorkspaceRoute =
    /^\/characters\/[^/]+\/(?:chat(?:\/[^/]+)?|memory|info|history|style)$/.test(
      pathname,
    );

  if (isMyCharactersRoute) {
    return (
      <div className="min-h-dvh w-full bg-background">
        <main id="main-content" className="min-h-dvh w-full">
          {children}
        </main>
      </div>
    );
  }

  if (isCharacterWorkspaceRoute) {
    return (
      <div className="h-dvh w-full overflow-hidden bg-background">
        <main
          id="main-content"
          className="h-full min-h-0 w-full overflow-hidden"
        >
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background">
      <TopBar />

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[250px] shrink-0 border-r border-border/60 bg-background lg:block">
          <div className="sticky top-[calc(68px+env(safe-area-inset-top))] h-[calc(100dvh-68px-env(safe-area-inset-top))] overflow-y-auto px-4 py-6">
            <Sidebar />
          </div>
        </aside>

        <main
          id="main-content"
          className="min-w-0 flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-3 sm:pb-8 sm:pt-4"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>

      <BottomNavigation />
    </div>
  );
}
