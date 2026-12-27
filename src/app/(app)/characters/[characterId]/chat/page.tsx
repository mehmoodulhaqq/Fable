
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChatWorkspace } from "@/features/conversations/chat-workspace";
import { GuestChatStart } from "@/features/conversations/guest-chat-client";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import { ensureConversationForCharacter } from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Chat",
};

export default async function StartChatPage({
  params,
  searchParams,
}: PageProps<"/characters/[characterId]/chat">) {
  const [{ characterId }, query] = await Promise.all([
    params,
    searchParams,
  ]);

  const prompt =
    typeof query.prompt === "string" ? query.prompt.slice(0, 4000) : "";

  // Character lookup and authentication do not depend on each other.
  const [character, user] = await Promise.all([
    getCharacterProfile(characterId),
    getCurrentUser().catch(() => null),
  ]);

  if (!character) {
    notFound();
  }

  if (user) {
    // The conversation and profile are independent requests.
    const [conversation, profileResult] = await Promise.all([
      ensureConversationForCharacter(user.id, characterId),
      (async () => {
        const supabase = await createClient();

        return supabase
          .from("profiles")
          .select("avatar_url")
          .eq("id", user.id)
          .maybeSingle();
      })(),
    ]);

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
        initialDraft={prompt}
        mode="auth"
      />
    );
  }

  if (character.visibility !== "public") {
    notFound();
  }

  return <GuestChatStart characterId={characterId} prompt={prompt} />;
}
