
import type { Metadata } from "next";

import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { GalleryWorkflow } from "@/features/gallery/gallery-workflow";
import { getCurrentUser } from "@/server/security/authorization";
import { listGalleryItemsForUser } from "@/server/services/gallery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Gallery",
};

export default async function GalleryPage() {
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

          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-surface/80 px-4 py-2 text-xs font-semibold text-muted">
            <span className="text-foreground tabular-nums">{items.length}</span>
            {items.length === 1 ? "saved image" : "saved images"}
          </div>
        </div>
      </header>

      <div className="rounded-3xl border border-border/70 bg-surface/50 p-3 shadow-lg shadow-black/5 backdrop-blur-sm sm:p-5">
        <GalleryWorkflow items={items} />
      </div>
    </main>
  );
}
