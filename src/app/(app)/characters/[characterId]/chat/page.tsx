
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { GuestChatStart } from "@/features/conversations/guest-chat-client";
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
    const conversation = await ensureConversationForCharacter(
      user.id,
      characterId,
    );

    const queryString = prompt.trim()
      ? `?prompt=${encodeURIComponent(prompt)}`
      : "";

    redirect(
      `/characters/${encodeURIComponent(characterId)}/chat/${encodeURIComponent(conversation.id)}${queryString}`,
    );
  }

  if (character.visibility !== "public") {
    notFound();
  }

  return <GuestChatStart characterId={characterId} prompt={prompt} />;
}
