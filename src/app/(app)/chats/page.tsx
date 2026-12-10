import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { EmptyState } from "@/components/feedback-states";
import { GuestChatsList } from "@/features/conversations/guest-chat-client";
import { getDiscoveryCharacters } from "@/server/services/discovery-service";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/security/authorization";
import {
  listConversationsForUser,
} from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Chats",
};

export default async function ChatsPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    const publicCharacters = await getDiscoveryCharacters();
    const characterNames = Object.fromEntries(publicCharacters.map((character) => [character.id, character.name]));
    const characterAvatarUrls = Object.fromEntries(publicCharacters.map((character) => [character.id, character.avatarUrl]));

    return (
      <section className="mx-auto w-full max-w-3xl p-4 sm:p-6 lg:p-8"><header className="mb-6"><h1 className="text-2xl font-semibold tracking-tight">Chats</h1><p className="text-sm text-muted">Every conversation you are part of, newest first.</p></header><GuestChatsList characterNames={characterNames} characterAvatarUrls={characterAvatarUrls} /></section>
    );
  }

  const conversations = await listConversationsForUser(user.id);

  if (conversations.length === 0) {
    return (
      <section className="mx-auto max-w-3xl p-4 sm:p-6 lg:p-8">
        <EmptyState
          title="No conversations yet"
          description="Start a chat from any character and it will appear here."
        />
      </section>
    );
  }

  const characterIds = [...new Set(conversations.map((c) => c.characterId))];
  const supabase = await createClient();
  const characterNames = new Map<string, string>();
  const characterAvatars = new Map<string, string | null>();

  if (characterIds.length > 0) {
    const { data: characters } = await supabase
      .from("characters")
      .select("id, name, avatar_url")
      .in("id", characterIds);

    for (const character of characters ?? []) {
      characterNames.set(character.id, character.name);
      characterAvatars.set(character.id, character.avatar_url);
    }
  }

  return (
    <section className="mx-auto w-full max-w-3xl p-4 sm:p-6 lg:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Chats</h1>
        <p className="text-sm text-muted">
          Every conversation you are part of, newest first.
        </p>
      </header>

      <ul className="grid gap-2.5">
        {conversations.map((conversation) => {
          const lastMessage =
            conversation.messages[conversation.messages.length - 1];

          return (
            <li key={conversation.id}>
              <Link
                href={`/characters/${conversation.characterId}/chat/${conversation.id}`}
                className="grid gap-1 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary/50 hover:bg-surface-raised"
              >
                <span className="flex min-w-0 items-center gap-3"><Avatar src={characterAvatars.get(conversation.characterId)} alt="" size="sm" /><span className="truncate text-sm font-semibold text-foreground">{characterNames.get(conversation.characterId) ?? "A character"}</span></span>
                <span className="line-clamp-1 pl-11 text-xs text-muted">
                  {conversation.messages.length} message
                  {conversation.messages.length === 1 ? "" : "s"}
                  {lastMessage ? ` · Last: ${lastMessage.content.slice(0, 60)}` : ""}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
