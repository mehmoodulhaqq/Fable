import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { listGalleryItemsForUser } from "@/server/services/gallery-service";
import { GalleryWorkflow } from "@/features/gallery/gallery-workflow";

export const instant = false;

export const metadata: Metadata = {
  title: "Gallery",
};

export default async function GalleryPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <EmptyState
        title="Sign in to view the gallery"
        description="Saved images appear here once you are signed in."
        action={
          <Link
            href={ROUTES.home}
            className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-contrast transition-colors hover:bg-primary/90"
          >
            Back to Home
          </Link>
        }
      />
    );
  }

  const items = await listGalleryItemsForUser(user.id);

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Gallery</h1>
        <p className="text-sm text-muted">
          Images you have saved from Imagine.
        </p>
      </div>

      <GalleryWorkflow items={items} />
    </div>
  );
}
