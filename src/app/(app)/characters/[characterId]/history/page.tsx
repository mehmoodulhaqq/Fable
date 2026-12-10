import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/feedback-states";
import { GuestHistoryList } from "@/features/conversations/guest-chat-client";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import { listConversationsForCharacter } from "@/server/services/conversation-service";

export const instant = false;

export const metadata: Metadata = {
  title: "History",
};

export default async function HistoryPage({
  params,
}: PageProps<"/characters/[characterId]/history">) {
  const { characterId } = await params;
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
      <section className="mx-auto w-full max-w-3xl p-4 sm:p-6 lg:p-8">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">History</h1>
          <p className="text-sm text-muted/70">
            Past conversations with this character, newest first.
          </p>
        </header>
        <GuestHistoryList characterId={characterId} />
      </section>
    );
  }

  const conversations = await listConversationsForCharacter(user.id, characterId);

  return (
    <section className="mx-auto w-full max-w-3xl p-4 sm:p-6 lg:p-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">History</h1>
        <p className="text-sm text-muted/70">
          Past conversations with this character, newest first.
        </p>
      </header>

      {conversations.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Conversations with this character will appear here."
        />
      ) : (
        <ul className="grid gap-2.5">
          {conversations.map((conversation) => (
            <li key={conversation.id}>
              <Link
                href={`/characters/${characterId}/chat/${conversation.id}`}
                className="grid gap-1 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-primary/50 hover:bg-surface-raised"
              >
                <span className="text-sm font-semibold text-foreground">
                  {conversation.messages.length} message
                  {conversation.messages.length === 1 ? "" : "s"}
                </span>
                <span className="text-xs text-muted">
                  Started {new Date(conversation.startedAt).toLocaleDateString()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
