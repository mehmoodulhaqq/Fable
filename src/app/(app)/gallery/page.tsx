
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { GalleryWorkflow } from "@/features/gallery/gallery-workflow";
import { getCurrentUser } from "@/server/security/authorization";
import { listGalleryItemsForUser } from "@/server/services/gallery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Gallery",
};

function GallerySkeleton() {
  return (
    <main className="relative mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-8 animate-pulse">
        <div className="mb-4 h-3 w-32 rounded bg-surface-raised" />
        <div className="h-10 w-64 max-w-full rounded-lg bg-surface-raised" />
        <div className="mt-3 h-4 w-80 max-w-full rounded bg-surface-raised" />
      </div>

      <section
        aria-label="Loading your gallery"
        aria-busy="true"
        className="min-h-64 rounded-3xl border border-border/70 bg-surface/50 p-3 shadow-lg shadow-black/5 backdrop-blur-sm sm:p-5"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div
              key={index}
              className="aspect-square animate-pulse rounded-2xl border border-border/70 bg-surface-raised"
            />
          ))}
        </div>
      </section>
    </main>
  );
}

async function GalleryPageContent() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <SignInPrompt
        title="Your gallery"
        description="Images you save from Imagine appear here. Sign in with Google to keep your gallery — your guest chats move with you too."
      />
    );
  }

  const items = await listGalleryItemsForUser(user.id);

  return (
    <main className="relative mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <header className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Your collection
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Your gallery
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              A collection of images you've created and saved with Imagine.
            </p>
          </div>

          <Link
            href="/gallery/create"
            className="inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/15 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create a new image
          </Link>
        </div>
      </header>

      <section className="min-h-64 rounded-3xl border border-border/70 bg-surface/50 p-3 shadow-lg shadow-black/5 backdrop-blur-sm sm:p-5">
        <div className="mb-5 flex justify-end">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-4 py-2 text-xs font-semibold text-muted">
            <span className="text-foreground tabular-nums">{items.length}</span>
            {items.length === 1 ? "saved image" : "saved images"}
          </span>
        </div>

        <GalleryWorkflow items={items} />
      </section>
    </main>
  );
}

export default function GalleryPage() {
  return (
    <Suspense fallback={<GallerySkeleton />}>
      <GalleryPageContent />
    </Suspense>
  );
}
