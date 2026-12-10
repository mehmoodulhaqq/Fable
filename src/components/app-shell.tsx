import type { ReactNode } from "react";
import { BottomNavigation } from "@/components/bottom-navigation";
import { TopBar } from "@/components/top-bar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface-raised focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground"
      >
        Skip to content
      </a>
      <TopBar />
      <main
        id="main-content"
        className="mx-auto w-full max-w-2xl flex-1 px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6"
      >
        {children}
      </main>
      <BottomNavigation />
    </div>
  );
}
