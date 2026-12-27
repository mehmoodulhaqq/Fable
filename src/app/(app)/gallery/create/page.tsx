
import type { Metadata } from "next";
import Link from "next/link";

import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { CreateImageWorkflow } from "@/features/gallery/create-image-workflow";
import { getCurrentUser } from "@/server/security/authorization";

export const instant = false;

export const metadata: Metadata = {
  title: "Create Image",
};

export default async function CreateGalleryImagePage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <SignInPrompt
        title="Create your images"
        description="Sign in to generate images and save them to your personal Gallery."
      />
    );
  }

  return (
    <main className="relative mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

      <div className="mb-7">
        <Link
          href="/gallery"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-surface/80 px-4 text-sm font-semibold text-muted backdrop-blur transition-colors hover:border-primary/40 hover:bg-surface-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span aria-hidden="true">←</span>
          Back to Gallery
        </Link>
      </div>

      <header className="mb-8">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          Imagine something
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Create an image
        </h1>

        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
          Turn your imagination into images. Choose a format, describe what
          you want, and let Fable create it.
        </p>
      </header>

      <div className="rounded-3xl border border-border/70 bg-surface/70 p-4 shadow-xl shadow-black/5 backdrop-blur-xl sm:p-7">
        <CreateImageWorkflow />
      </div>
    </main>
  );
}
