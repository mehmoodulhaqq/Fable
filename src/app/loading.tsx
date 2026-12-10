
import { LoadingState } from "@/components/feedback-states";

export default function Loading() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/10 blur-[100px]" />
        <div className="absolute left-1/3 top-1/3 size-48 rounded-full bg-violet-500/10 blur-[90px]" />
      </div>

      <div className="relative">
        <LoadingState label="Preparing Fable" />
      </div>
    </main>
  );
}
