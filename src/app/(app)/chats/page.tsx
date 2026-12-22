import type { Metadata } from "next";
import Link from "next/link";

import { Avatar } from "@/components/avatar";
import { GuestChatsList } from "@/features/conversations/guest-chat-client";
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

  // Group conversations so each character appears only once.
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

          <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-surface">
            {characterGroups.map((group) => {
              const characterName =
                characterNames.get(group.characterId) ?? "A character";

              const latestConversation = group.latestConversation;

              const messagePreview = latestConversation.latestMessage
                ? latestConversation.latestMessage
                    .replace(/\s+/g, " ")
                    .trim()
                : "Start a new conversation";

              return (
                <li key={group.characterId}>
                  <Link
                    href={`/characters/${group.characterId}/history`}
                    className="group flex items-center gap-3 px-4 py-4 transition-colors hover:bg-surface-raised sm:gap-4 sm:px-5 sm:py-5"
                  >
                    <div className="relative shrink-0">
                      <Avatar
                        src={characterAvatars.get(group.characterId)}
                        alt={characterName}
                        size="lg"
                      />

                      <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-surface bg-emerald-500" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-semibold text-foreground transition-colors group-hover:text-primary sm:text-base">
                          {characterName}
                        </h3>

                        <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary">
                          {group.conversationCount}{" "}
                          {group.conversationCount === 1
                            ? "conversation"
                            : "conversations"}
                        </span>
                      </div>

                      <p className="line-clamp-1 text-xs leading-5 text-muted sm:text-sm">
                        {messagePreview}
                      </p>
                    </div>

                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-all group-hover:bg-primary/10 group-hover:text-primary">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        className="size-5"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}