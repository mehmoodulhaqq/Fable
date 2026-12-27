
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChatWorkspace } from "@/features/conversations/chat-workspace";
import { GuestChatView } from "@/features/conversations/guest-chat-client";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import { getConversation } from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Chat",
};

export default async function ChatPage({
  params,
  searchParams,
}: PageProps<"/characters/[characterId]/chat/[conversationId]">) {
  const [{ characterId, conversationId }, query] = await Promise.all([
    params,
    searchParams,
  ]);

  const initialDraft =
    typeof query.prompt === "string" ? query.prompt.slice(0, 4000) : "";

  // These requests are independent, so run them concurrently.
  const [character, user] = await Promise.all([
    getCharacterProfile(characterId),
    getCurrentUser().catch(() => null),
  ]);

  if (!character) {
    notFound();
  }

  if (!user) {
    if (character.visibility !== "public") {
      notFound();
    }

    return (
      <GuestChatView
        characterId={characterId}
        conversationId={conversationId}
        characterName={character.name}
        characterAvatarUrl={character.avatarUrl}
        characterTagline={character.tagline}
        starters={character.greetings}
        initialDraft={initialDraft}
      />
    );
  }

  // Load the conversation and profile simultaneously.
  const [conversation, profileResult] = await Promise.all([
    getConversation(user.id, conversationId),
    (async () => {
      const supabase = await createClient();

      return supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", user.id)
        .maybeSingle();
    })(),
  ]);

  if (!conversation || conversation.characterId !== characterId) {
    notFound();
  }

  return (
    <ChatWorkspace
      key={conversation.id}
      conversation={conversation}
      characterId={characterId}
      characterName={character.name}
      characterAvatarUrl={character.avatarUrl}
      characterTagline={character.tagline}
      starters={character.greetings}
      userAvatarUrl={profileResult.data?.avatar_url ?? null}
      initialDraft={initialDraft}
      mode="auth"
    />
  );
}
