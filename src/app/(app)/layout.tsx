
import { Suspense, type ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { RouteHistoryTracker } from "@/components/route-history-tracker";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <RouteHistoryTracker />
      <AppShell>
        <Suspense
          fallback={
            <div
              className="min-h-[60vh]"
              aria-busy="true"
              aria-label="Loading page"
            />
          }
        >
          {children}
        </Suspense>
      </AppShell>
    </>
  );
}
