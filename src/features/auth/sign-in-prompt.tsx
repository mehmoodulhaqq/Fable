
"use client";

import Link from "next/link";

import { GoogleSignInButton } from "@/features/auth/sign-in-button";
import { ROUTES } from "@/lib/constants";

export function SignInPrompt({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="relative mx-auto w-full max-w-lg overflow-hidden px-4 py-8 sm:px-6">
      {/* Ambient background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-20 top-10 size-56 rounded-full bg-cyan-400/10 blur-[90px]" />
        <div className="absolute -right-20 bottom-0 size-56 rounded-full bg-violet-500/10 blur-[90px]" />
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-surface/90 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.25)] backdrop-blur-xl sm:p-9">
        {/* Decorative gradient */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-cyan-300/70 to-transparent"
        />

        <div className="grid justify-items-center gap-6 text-center">
          {/* Brand visual */}
          <div className="relative flex size-20 items-center justify-center">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-3xl bg-linear-to-br from-cyan-400/25 via-blue-500/15 to-violet-500/25 blur-xl"
            />
            <div className="relative flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-surface-raised shadow-lg">
              <span className="bg-linear-to-br from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-3xl font-bold text-transparent">
                F
              </span>
            </div>
            <span
              aria-hidden="true"
              className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-surface bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,0.8)]"
            />
          </div>

          <div className="grid gap-3">
            <span className="mx-auto inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/5 px-3 py-1 text-xs font-medium tracking-wide text-cyan-200">
              <span className="size-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.8)]" />
              YOUR NEXT CHAPTER
            </span>

            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {title}
            </h1>

            <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted">
              {description}
            </p>
          </div>

          <div className="grid w-full gap-4">
            <GoogleSignInButton />

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted">
                Or
              </span>
              <span className="h-px flex-1 bg-line" />
            </div>

            <Link
              href={ROUTES.home}
              className="group flex min-h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface-raised/60 px-4 text-sm font-medium text-foreground transition-all duration-200 hover:border-cyan-300/30 hover:bg-surface-raised"
            >
              Keep exploring as a guest
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
          </div>

          <p className="max-w-xs text-xs leading-relaxed text-muted">
            Your stories and conversations are waiting. Sign in to keep your
            experience connected across devices.
          </p>
        </div>
      </div>
    </section>
  );
}
