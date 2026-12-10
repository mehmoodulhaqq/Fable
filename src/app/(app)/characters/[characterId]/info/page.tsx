
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CharacterWorkspaceNav } from "@/components/character-workspace-nav";
import { CharacterProfileView } from "@/features/characters/character-profiles";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Character",
};

export default async function CharacterInfoPage({
  params,
  searchParams,
}: PageProps<"/characters/[characterId]/info">) {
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

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <CharacterWorkspaceNav
        characterId={characterId}
        conversationId={conversationId}
      />

      <main className="relative min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/10 blur-[140px]" />

        <div className="relative mx-auto w-full max-w-7xl">
          <section className="relative isolate overflow-hidden rounded-3xl border border-border/70 bg-surface shadow-2xl shadow-black/10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-32 -top-40 -z-10 size-96 rounded-full bg-primary/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-40 -left-32 -z-10 size-96 rounded-full bg-accent/10 blur-3xl"
            />

            <div className="relative p-4 sm:p-7 lg:p-10">
              <CharacterProfileView
                character={character}
                isOwner={Boolean(user && user.id === character.creatorId)}
              />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
