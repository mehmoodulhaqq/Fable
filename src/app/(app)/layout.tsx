
import type { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { RouteHistoryTracker } from "@/components/route-history-tracker";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <RouteHistoryTracker />
      <AppShell>{children}</AppShell>
    </>
  );
}
