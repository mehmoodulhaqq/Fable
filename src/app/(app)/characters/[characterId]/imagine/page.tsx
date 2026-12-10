import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/feedback-states";
import { SignInPrompt } from "@/features/auth/sign-in-prompt";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import {
  listConversationsForCharacter,
} from "@/server/services/conversation-service";
import { generateCharacterImages } from "@/server/services/image-service";
import { ImagineImageActions } from "@/features/characters/imagine-workflow";
import type { ImagineImageOption } from "@/features/characters/imagine-workflow";

export const instant = false;

export const metadata: Metadata = {
  title: "Imagine",
};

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
      <section className="max-w-md mx-auto p-6 sm:p-8 lg:p-8 bg-surface rounded-lg border border-border">
        <EmptyState
          title="No conversation yet"
          description="Start a chat with this character before imagining."
        />
      </section>
    );
  }

  const lastMessage = [...conversations[0].messages]
    .reverse()
    .find((message) => message.role === "assistant");

  if (!lastMessage || !lastMessage.content.trim()) {
    return (
      <section className="max-w-md mx-auto p-6 sm:p-8 lg:p-8 bg-surface rounded-lg border border-border">
        <EmptyState
          title="No reply to imagine"
          description="Send a message in the conversation first."
        />
      </section>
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
      <section className="max-w-md mx-auto p-6 sm:p-8 lg:p-8 bg-surface rounded-lg border border-border">
        <EmptyState
          title="Image generation is not available"
          description="Configure the image service to create imagines."
        />
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Imagine</h1>
        <p className="text-sm text-muted/70">
          Variations of what is happening in the latest reply.
        </p>
      </header>

      <ImagineImageActions images={images} />
    </section>
  );
}