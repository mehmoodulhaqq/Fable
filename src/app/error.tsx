"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/feedback-states";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center px-6 py-16">
      <ErrorState
        className="w-full max-w-sm"
        title="Something went wrong"
        description="An unexpected error stopped this page from loading. You can try again."
        onRetry={reset}
      />
    </div>
  );
}
