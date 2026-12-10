
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/feedback-states";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import {
  ImagineImageActions,
  type ImagineImageOption,
} from "@/features/characters/imagine-workflow";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import { listConversationsForCharacter } from "@/server/services/conversation-service";
import { generateCharacterImages } from "@/server/services/image-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Imagine",
};

function ImagineEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <main className="relative mx-auto flex min-h-[55vh] w-full max-w-3xl items-center justify-center px-4 py-10 sm:px-6">
      <div className="pointer-events-none absolute left-1/2 top-1/2 -z-10 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[110px]" />

      <div className="w-full rounded-3xl border border-border/70 bg-surface/80 p-6 shadow-2xl shadow-black/10 backdrop-blur-xl sm:p-10">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-2xl text-primary">
          ✧
        </div>

        <EmptyState title={title} description={description} />
      </div>
    </main>
  );
}

export default async function ImaginePage({
  params,
}: PageProps<"/characters/[characterId]/imagine">) {
  const { characterId } = await params;
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <SignInPrompt
        title="Imagine"
        description="Generate images from a conversation. Sign in with Google to use Imagine — your guest chats move with you too."
      />
    );
  }

  const character = await getCharacterProfile(characterId);

  if (!character) {
    notFound();
  }

  const conversations = await listConversationsForCharacter(
    user.id,
    characterId,
  );

  if (conversations.length === 0) {
    return (
      <ImagineEmptyState
        title="No conversation yet"
        description="Start a chat with this character before imagining."
      />
    );
  }

  const lastMessage = [...conversations[0].messages]
    .reverse()
    .find((message) => message.role === "assistant");

  if (!lastMessage || !lastMessage.content.trim()) {
    return (
      <ImagineEmptyState
        title="No reply to imagine"
        description="Send a message in the conversation first."
      />
    );
  }

  let images: ImagineImageOption[] = [];

  try {
    const generated = await generateCharacterImages(
      lastMessage.content.trim(),
      3,
    );

    images = generated.map((image) => ({
      url: `data:${image.mimeType};base64,${image.data}`,
      mimeType: image.mimeType,
    }));
  } catch {
    // The image service is not configured; the page shows the empty state.
  }

  if (images.length === 0) {
    return (
      <ImagineEmptyState
        title="Image generation is not available"
        description="Configure the image service to create imagines."
      />
    );
  }

  return (
    <main className="relative mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="pointer-events-none absolute right-0 top-0 -z-10 size-80 rounded-full bg-primary/10 blur-[130px]" />

      <header className="mb-8 max-w-2xl">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
          <span className="size-1.5 rounded-full bg-primary" />
          CREATIVE STUDIO
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Imagine
        </h1>

        <p className="mt-3 text-sm leading-7 text-muted sm:text-base">
          Bring the latest conversation to life. Explore visual variations
          inspired by what your character just said.
        </p>
      </header>

      <section className="rounded-3xl border border-border/70 bg-surface/60 p-3 shadow-xl shadow-black/5 backdrop-blur-sm sm:p-5 lg:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 px-1">
          <div>
            <h2 className="text-base font-semibold">Generated variations</h2>
            <p className="mt-1 text-xs text-muted">
              Choose an image to save it to your gallery.
            </p>
          </div>

          <span className="rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-medium text-muted">
            {images.length} {images.length === 1 ? "image" : "images"}
          </span>
        </div>

        <ImagineImageActions images={images} />
      </section>
    </main>
  );
}
