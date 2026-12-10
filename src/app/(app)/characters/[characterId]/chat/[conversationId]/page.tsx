import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatWorkspace } from "@/features/conversations/chat-workspace";
import { GuestChatView } from "@/features/conversations/guest-chat-client";
import { getCurrentUser } from "@/server/security/authorization";
import {
  getCharacterProfile,
} from "@/server/services/character-service";
import {
  getConversation,
} from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Chat",
};

export default async function ChatPage({
  params,
}: PageProps<"/characters/[characterId]/chat/[conversationId]">) {
  const { characterId, conversationId } = await params;

  const character = await getCharacterProfile(characterId);
  if (!character) {
    notFound();
  }

  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    if (character.visibility !== "public") {
      notFound();
    }
    return (
      <section className="p-4 sm:p-6 lg:p-8">
        <GuestChatView
          characterId={characterId}
          conversationId={conversationId}
          characterName={character.name}
        />
      </section>
    );
  }

  const conversation = await getConversation(user.id, conversationId);

  if (!conversation || conversation.characterId !== characterId) {
    notFound();
  }

  return (
    <section className="p-4 sm:p-6 lg:p-8">
      <ChatWorkspace
        conversation={conversation}
        characterId={characterId}
        characterName={character.name}
        mode="auth"
      />
    </section>
  );
}
