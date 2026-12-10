import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/feedback-states";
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
      <EmptyState
        title="Sign in to view Imagine"
        description="Imagine is available to signed-in users."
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
      <EmptyState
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
      <EmptyState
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
      <EmptyState
        title="Image generation is not available"
        description="Configure the image service to create imagines."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Imagine</h1>
        <p className="text-sm text-muted">
          Variations of what is happening in the latest reply.
        </p>
      </div>

      <ImagineImageActions images={images} />
    </div>
  );
}
