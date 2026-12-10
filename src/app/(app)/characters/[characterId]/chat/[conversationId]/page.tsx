import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatWorkspace } from "@/features/conversations/chat-workspace";
import { GuestChatView } from "@/features/conversations/guest-chat-client";
import { createClient } from "@/lib/supabase/server";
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
  searchParams,
}: PageProps<"/characters/[characterId]/chat/[conversationId]">) {
  const { characterId, conversationId } = await params;
  const query = await searchParams;
  const initialDraft = typeof query.prompt === "string" ? query.prompt.slice(0, 4000) : "";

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
          characterAvatarUrl={character.avatarUrl}
          characterTagline={character.tagline}
          starters={character.greetings}
          initialDraft={initialDraft}
        />
      </section>
    );
  }

  const conversation = await getConversation(user.id, conversationId);

  if (!conversation || conversation.characterId !== characterId) {
    notFound();
  }

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  const userAvatarUrl = profile?.avatar_url ?? null;

  return (
    <section className="p-4 sm:p-6 lg:p-8">
      <ChatWorkspace
        key={conversation.id}
        conversation={conversation}
        characterId={characterId}
        characterName={character.name}
        characterAvatarUrl={character.avatarUrl}
        characterTagline={character.tagline}
        starters={character.greetings}
        userAvatarUrl={userAvatarUrl}
        initialDraft={initialDraft}
        mode="auth"
      />
    </section>
  );
}
