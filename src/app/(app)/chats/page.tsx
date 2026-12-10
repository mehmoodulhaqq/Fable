import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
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
    return (
      <EmptyState
        title="Sign in to view your chats"
        description="Your conversations will appear here once you are signed in."
        action={
          <Link
            href={ROUTES.home}
            className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-sm font-medium text-primary-contrast transition-colors hover:bg-primary/90"
          >
            Back to Home
          </Link>
        }
      />
    );
  }

  const conversations = await listConversationsForUser(user.id);

  if (conversations.length === 0) {
    return (
      <EmptyState
        title="No conversations yet"
        description="Start a chat from any character and it will appear here."
      />
    );
  }

  const characterIds = [...new Set(conversations.map((c) => c.characterId))];
  const supabase = await createClient();
  const characterNames = new Map<string, string>();

  if (characterIds.length > 0) {
    const { data: characters } = await supabase
      .from("characters")
      .select("id, name")
      .in("id", characterIds);

    for (const character of characters ?? []) {
      characterNames.set(character.id, character.name);
    }
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">Chats</h1>
        <p className="text-sm text-muted">
          Every conversation you are part of, newest first.
        </p>
      </div>

      <ul className="grid gap-2.5">
        {conversations.map((conversation) => {
          const lastMessage =
            conversation.messages[conversation.messages.length - 1];

          return (
            <li key={conversation.id}>
              <Link
                href={`/characters/${conversation.characterId}/chat/${conversation.id}`}
                className="grid gap-1 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-primary/50 hover:bg-surface-raised"
              >
                <span className="text-sm font-semibold text-foreground">
                  {characterNames.get(conversation.characterId) ??
                    "A character"}
                </span>
                <span className="text-xs text-muted">
                  {conversation.messages.length} message
                  {conversation.messages.length === 1 ? "" : "s"}
                  {lastMessage ? ` · Last: ${lastMessage.content.slice(0, 60)}` : ""}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
