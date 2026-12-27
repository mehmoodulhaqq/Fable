
"use client";

import { useRouter, usePathname } from "next/navigation";

import { getPreviousAppPath } from "@/components/route-history-tracker";

export function StandaloneCharacterBackButton() {
  const router = useRouter();
  const pathname = usePathname();

  const handleBack = () => {
    const previousPath = getPreviousAppPath();

    if (
      previousPath &&
      previousPath.startsWith("/") &&
      !previousPath.startsWith("//") &&
      previousPath !== pathname
    ) {
      router.push(previousPath);
      return;
    }

    router.push("/home");
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border/70 bg-surface/80 px-4 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      aria-label="Go back"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="size-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 12H5" />
        <path d="m12 19-7-7 7-7" />
      </svg>

      Back
    </button>
  );
}
