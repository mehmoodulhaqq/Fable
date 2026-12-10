
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-6 py-16 text-center">
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 size-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/10 blur-[110px]" />
        <div className="absolute -left-20 top-10 size-64 rounded-full bg-blue-500/10 blur-[100px]" />
        <div className="absolute -right-20 bottom-0 size-64 rounded-full bg-violet-500/10 blur-[100px]" />
      </div>

      <div className="relative flex w-full max-w-lg flex-col items-center gap-6">
        {/* 404 visual */}
        <div className="relative flex size-40 items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-cyan-300/10"
          />
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full border border-violet-300/15"
          />
          <div
            aria-hidden="true"
            className="absolute inset-8 rounded-full bg-linear-to-br from-cyan-400/10 via-blue-500/10 to-violet-500/10 blur-xl"
          />

          <span className="relative bg-linear-to-br from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-6xl font-bold tracking-tighter text-transparent">
            404
          </span>

          <span className="absolute right-5 top-5 size-2 rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(103,232,249,0.9)]" />
          <span className="absolute bottom-7 left-5 size-1.5 rounded-full bg-violet-300 shadow-[0_0_12px_rgba(196,181,253,0.8)]" />
        </div>

        <div className="grid gap-3">
          <span className="mx-auto rounded-full border border-cyan-300/20 bg-cyan-300/5 px-3 py-1 text-xs font-medium tracking-widest text-cyan-200">
            LOST IN THE STORY?
          </span>

          <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            This page isn&apos;t part of the story
          </h1>

          <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted">
            The page you&apos;re looking for doesn&apos;t exist or has moved
            somewhere new. Let&apos;s get you back to the story.
          </p>
        </div>

        <Link
          href="/"
          className="group mt-2 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-linear-to-r from-cyan-300 via-blue-400 to-violet-400 px-6 text-sm font-semibold text-slate-950 shadow-[0_0_30px_rgba(56,189,248,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_40px_rgba(56,189,248,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Back to Fable
          <span
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
      </div>
    </main>
  );
}
