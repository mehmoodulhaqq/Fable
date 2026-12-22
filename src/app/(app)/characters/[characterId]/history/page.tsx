
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/feedback-states";
import { GuestHistoryList } from "@/features/conversations/guest-chat-client";
import { HistoryConversationList } from "@/features/conversations/history-conversation-list";
import { getCurrentUser } from "@/server/security/authorization";
import { listConversationSummariesForCharacter } from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "History",
};

export default async function HistoryPage({
  params,
}: PageProps<"/characters/[characterId]/history">) {
  const { characterId } = await params;

  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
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
    );
  }

  const conversations = await listConversationSummariesForCharacter(
    user.id,
    characterId,
  );

  return (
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

        <HistoryConversationList
          characterId={characterId}
          conversations={conversations}
        />
      </div>
    </main>
  );
}
