
import type { Metadata } from "next";
import Link from "next/link";

import { GuestChatsList } from "@/features/conversations/guest-chat-client";
import { ChatsListClient } from "@/features/conversations/chats-list-client";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/server/security/authorization";
import { getDiscoveryCharacters } from "@/server/services/discovery-service";
import { listConversationSummariesForUser } from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Chats",
};

export default async function ChatsPage() {
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    const publicCharacters = await getDiscoveryCharacters();

    const characterNames = Object.fromEntries(
      publicCharacters.map((character) => [character.id, character.name]),
    );

    const characterAvatarUrls = Object.fromEntries(
      publicCharacters.map((character) => [
        character.id,
        character.avatarUrl,
      ]),
    );

    return (
      <main className="mx-auto min-h-full w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <header className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Your conversations
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Chats
          </h1>

          <p className="mt-2 text-sm text-muted sm:text-base">
            Pick up where your conversations left off.
          </p>
        </header>

        <GuestChatsList
          characterNames={characterNames}
          characterAvatarUrls={characterAvatarUrls}
        />
      </main>
    );
  }

  const conversations = await listConversationSummariesForUser(user.id);

  const conversationsByCharacter = new Map<
    string,
    typeof conversations
  >();

  for (const conversation of conversations) {
    const existing =
      conversationsByCharacter.get(conversation.characterId) ?? [];

    existing.push(conversation);
    conversationsByCharacter.set(conversation.characterId, existing);
  }

  const characterGroups = Array.from(
    conversationsByCharacter.entries(),
  ).map(([characterId, characterConversations]) => ({
    characterId,
    conversations: characterConversations,
    latestConversation: characterConversations[0],
    conversationCount: characterConversations.length,
  }));

  const characterIds = characterGroups.map((group) => group.characterId);

  const supabase = await createClient();

  const characterNames = new Map<string, string>();
  const characterAvatars = new Map<string, string | null>();

  if (characterIds.length > 0) {
    const { data: characters, error } = await supabase
      .from("characters")
      .select("id, name, avatar_url")
      .in("id", characterIds);

    if (error) {
      throw error;
    }

    for (const character of characters ?? []) {
      characterNames.set(character.id, character.name);
      characterAvatars.set(character.id, character.avatar_url);
    }
  }

  return (
    <main className="mx-auto min-h-full w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="mb-8 sm:mb-10">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Your conversations
        </p>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Chats
            </h1>

            <p className="mt-2 text-sm text-muted sm:text-base">
              Pick up where your conversations left off.
            </p>
          </div>

          {characterGroups.length > 0 && (
            <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
              {characterGroups.length}{" "}
              {characterGroups.length === 1 ? "character" : "characters"}
            </span>
          )}
        </div>
      </header>

      {characterGroups.length === 0 ? (
        <section className="flex min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-surface/40 px-6 py-12 text-center">
          <div className="mb-5 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="size-8"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
            </svg>
          </div>

          <h2 className="text-xl font-semibold text-foreground">
            No conversations yet
          </h2>

          <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
            Your conversations with characters will appear here. Find someone
            interesting and start your first chat.
          </p>

          <Link
            href="/home"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98]"
          >
            Discover characters
          </Link>
        </section>
      ) : (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Your characters
            </h2>

            <span className="text-xs text-muted">
              {conversations.length}{" "}
              {conversations.length === 1
                ? "total conversation"
                : "total conversations"}
            </span>
          </div>

          <ChatsListClient
            chats={characterGroups.map((group) => ({
              characterId: group.characterId,
              characterName:
                characterNames.get(group.characterId) ?? "A character",
              avatarUrl: characterAvatars.get(group.characterId) ?? null,
              latestMessage: group.latestConversation.latestMessage,
              conversationCount: group.conversationCount,
            }))}
          />
        </section>
      )}
    </main>
  );
}
