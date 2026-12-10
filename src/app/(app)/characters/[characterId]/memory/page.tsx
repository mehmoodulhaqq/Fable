import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EmptyState } from "@/components/feedback-states";
import { ROUTES } from "@/lib/constants";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";
import { listMemoriesForCharacter } from "@/server/services/memory-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Memories",
};

export default async function MemoryPage({
  params,
}: PageProps<"/characters/[characterId]/memory">) {
  const { characterId } = await params;
  const user = await getCurrentUser().catch(() => null);

  if (!user) {
    return (
      <EmptyState
        title="Sign in to view memories"
        description="Memories are available to signed-in users."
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

  const memories = await listMemoriesForCharacter(characterId);

  if (memories.length === 0) {
    return (
      <EmptyState
        title="No memories yet"
        description="Memories are saved about this character from chats and by you."
      />
    );
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-0.5">
        <h1 className="text-2xl font-semibold tracking-tight">
          Memories
        </h1>
        <p className="text-sm text-muted">
          What is remembered about this character.
        </p>
      </div>

      <ul className="grid gap-2.5">
        {memories.map((memory) => (
          <li
            key={memory.id}
            className="rounded-2xl border border-line bg-surface p-4"
          >
            <p className="text-sm font-medium text-foreground">
              {memory.kind}
            </p>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">
              {memory.content}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
