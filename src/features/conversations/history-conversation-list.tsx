
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ConfirmDialog } from "@/components/dialogs";
import { EmptyState } from "@/components/feedback-states";

interface ConversationSummary {
  id: string;
  startedAt: string;
  messageCount: number;
}

interface HistoryConversationListProps {
  characterId: string;
  conversations: ConversationSummary[];
}

export function HistoryConversationList({
  characterId,
  conversations,
}: HistoryConversationListProps) {
  const router = useRouter();

  const [items, setItems] = useState(conversations);
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationSummary | null>(null);

  useEffect(() => {
    setItems(conversations);
  }, [conversations]);

  async function handleDelete() {
    if (!selectedConversation) return;

    const response = await fetch(
      `/api/chat?conversationId=${encodeURIComponent(
        selectedConversation.id,
      )}`,
      {
        method: "DELETE",
      },
    );

    if (!response.ok) {
      const result = await response.json().catch(() => null);

      throw new Error(
        typeof result?.error === "string"
          ? result.error
          : "Could not delete this conversation.",
      );
    }

    setItems((current) =>
      current.filter(
        (conversation) =>
          conversation.id !== selectedConversation.id,
      ),
    );

    setSelectedConversation(null);
    router.refresh();
  }

  return (
    <>
      {items.length === 0 ? (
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
            {items.map((conversation, index) => (
              <li
                key={conversation.id}
                className="flex min-w-0 items-center gap-2"
              >
                <Link
                  href={`/characters/${characterId}/chat/${conversation.id}`}
                  className="group flex min-w-0 flex-1 items-center gap-4 rounded-2xl border border-border/70 bg-surface/75 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface-raised hover:shadow-lg hover:shadow-primary/5 sm:p-5"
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
                      Conversation {items.length - index}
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

                <button
                  type="button"
                  onClick={() => setSelectedConversation(conversation)}
                  aria-label={`Delete conversation ${items.length - index}`}
                  title="Delete conversation"
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border/70 bg-surface/75 text-muted transition-colors hover:border-danger/30 hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="size-[18px]"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 7h16M10 11v6m4-6v6M5.5 7l1 13h11l1-13M9 7V4h6v3"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={selectedConversation !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedConversation(null);
        }}
        title="Delete conversation?"
        description="This conversation will be permanently deleted. This action cannot be undone."
        confirmLabel="Delete conversation"
        cancelLabel="Keep conversation"
        destructive
        onConfirm={handleDelete}
      />
    </>
  );
}
