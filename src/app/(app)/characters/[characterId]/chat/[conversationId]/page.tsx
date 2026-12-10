import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import {
  getCharacterProfile,
} from "@/server/services/character-service";
import {
  getConversation,
} from "@/server/services/conversation-service";
import { ChatWorkspace } from "@/features/conversations/chat-workspace";

export const instant = false;

export const metadata: Metadata = {
  title: "Chat",
};

export default async function ChatPage({
  params,
}: PageProps<"/characters/[characterId]/chat/[conversationId]">) {
  const { characterId, conversationId } = await params;

  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <EmptyState
        title="Sign in to view this chat"
        description="Conversations are available to signed-in users."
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

  const character = await getCharacterProfile(characterId);

  if (!character) {
    notFound();
  }

  const conversation = await getConversation(user.id, conversationId);

  if (!conversation || conversation.characterId !== characterId) {
    notFound();
  }

  return (
    <ChatWorkspace conversation={conversation} characterId={characterId} />
  );
}
