
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

let currentPath: string | null = null;
let previousPath: string | null = null;

export function getPreviousAppPath(): string | null {
  return previousPath;
}

export function RouteHistoryTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) {
      return;
    }

    if (currentPath === null) {
      currentPath = pathname;
      return;
    }

    if (currentPath !== pathname) {
      previousPath = currentPath;
      currentPath = pathname;
    }
  }, [pathname]);

  return null;
}
