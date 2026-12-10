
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
    <html lang="en">
      <body className="min-h-dvh bg-[#080B16] font-sans text-white antialiased">
        <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-16">
          {/* Ambient background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="absolute left-1/2 top-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/10 blur-[110px]" />
            <div className="absolute -left-20 top-10 size-64 rounded-full bg-blue-500/10 blur-[100px]" />
            <div className="absolute -right-20 bottom-0 size-64 rounded-full bg-violet-500/10 blur-[100px]" />
          </div>

          <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl backdrop-blur-xl sm:p-8">
            <div className="mb-6 flex justify-center">
              <div className="flex size-14 items-center justify-center rounded-2xl border border-red-300/15 bg-red-400/10 text-xl text-red-300">
                !
              </div>
            </div>

            <ErrorState
              className="w-full"
              title="Something went wrong"
              description="An unexpected error stopped this page from loading. You can try again."
              onRetry={reset}
            />
          </div>
        </main>
      </body>
    </html>
  );
}
