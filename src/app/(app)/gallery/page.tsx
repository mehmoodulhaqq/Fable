import type { Metadata } from "next";
import { getCurrentUser } from "@/server/security/authorization";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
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
      <SignInPrompt
        title="Your gallery"
        description="Images you save from Imagine appear here. Sign in with Google to keep your gallery — your guest chats move with you too."
      />
    );
  }

  const items = await listGalleryItemsForUser(user.id);

  return (
    <section className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Gallery</h1>
        <p className="text-sm text-muted/70">
          Images you have saved from Imagine.
        </p>
      </header>

      <GalleryWorkflow items={items} />
    </section>
  );
}