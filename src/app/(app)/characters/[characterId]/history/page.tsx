
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CharacterWorkspaceNav } from "@/components/character-workspace-nav";
import { EmptyState } from "@/components/feedback-states";
import { GuestHistoryList } from "@/features/conversations/guest-chat-client";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import { listConversationSummariesForCharacter } from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "History",
};

export default async function HistoryPage({
  params,
  searchParams,
}: PageProps<"/characters/[characterId]/history">) {
  const { characterId } = await params;
  const query = await searchParams;

  const conversationId =
    typeof query.conversationId === "string"
      ? query.conversationId
      : undefined;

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
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
        <CharacterWorkspaceNav
          characterId={characterId}
          conversationId={conversationId}
        />

        <main className="relative min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 sm:py-10">
          <div className="pointer-events-none absolute right-0 top-0 -z-10 size-72 rounded-full bg-primary/10 blur-[120px]" />

          <div className="relative mx-auto w-full max-w-4xl">
            <header className="mb-8">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                CONVERSATION ARCHIVE
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                History
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-7 text-muted sm:text-base">
                Revisit your past conversations with this character, starting
                with the newest.
              </p>
            </header>

            <section className="rounded-3xl border border-border/70 bg-surface/60 p-4 shadow-xl shadow-black/5 backdrop-blur-sm sm:p-6">
              <GuestHistoryList characterId={characterId} />
            </section>
          </div>
        </main>
      </div>
    );
  }

  const conversations = await listConversationSummariesForCharacter(
    user.id,
    characterId,
  );

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <CharacterWorkspaceNav
        characterId={characterId}
        conversationId={conversationId}
      />

      <main className="relative min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6 sm:py-10">
        <div className="pointer-events-none absolute right-0 top-0 -z-10 size-72 rounded-full bg-primary/10 blur-[120px]" />

        <div className="relative mx-auto w-full max-w-4xl">
          <header className="mb-8">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              CONVERSATION ARCHIVE
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  History
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-7 text-muted sm:text-base">
                  Revisit your past conversations with this character, starting
                  with the newest.
                </p>
              </div>

              {conversations.length > 0 && (
                <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted">
                  <span className="font-semibold text-foreground tabular-nums">
                    {conversations.length}
                  </span>{" "}
                  {conversations.length === 1
                    ? "conversation"
                    : "conversations"}
                </span>
              )}
            </div>
          </header>

          {conversations.length === 0 ? (
            <div className="rounded-3xl border border-border/70 bg-surface/60 px-4 py-12 shadow-lg shadow-black/5 sm:px-8 sm:py-16">
              <EmptyState
                title="No conversations yet"
                description="Conversations with this character will appear here."
              />
            </div>
          ) : (
            <section aria-label="Past conversations">
              <div className="mb-4 flex items-center gap-2">
                <span className="size-2 rounded-full bg-primary" />
                <h2 className="text-sm font-semibold">
                  Recent conversations
                </h2>
              </div>

              <ul className="grid gap-3">
                {conversations.map((conversation, index) => (
                  <li key={conversation.id}>
                    <Link
                      href={`/characters/${characterId}/chat/${conversation.id}`}
                      className="group flex min-w-0 items-center gap-4 rounded-2xl border border-border/70 bg-surface/75 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface-raised hover:shadow-lg hover:shadow-primary/5 sm:p-5"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-muted transition-colors group-hover:border-primary/20 group-hover:bg-primary/10 group-hover:text-primary">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          className="size-5"
                          aria-hidden="true"
                        >
                          <path
                            d="M8 10h8M8 14h5m-8 6 2.5-3H17a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v11a3 3 0 0 0 1 3Z"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-foreground">
                          Conversation {conversations.length - index}
                        </span>

                        <span className="mt-1 block text-xs text-muted">
                          {conversation.messageCount}{" "}
                          {conversation.messageCount === 1
                            ? "message"
                            : "messages"}
                          <span className="mx-2 text-border">•</span>
                          {new Date(
                            conversation.startedAt,
                          ).toLocaleDateString()}
                        </span>
                      </span>

                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition-all group-hover:translate-x-0.5 group-hover:text-primary">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          className="size-4"
                          aria-hidden="true"
                        >
                          <path
                            d="m9 18 6-6-6-6"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
