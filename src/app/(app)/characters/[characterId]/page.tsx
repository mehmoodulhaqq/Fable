
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CharacterProfileView } from "@/features/characters/character-profiles";
import { getCurrentUser } from "@/server/security/authorization";
import { getCharacterProfile } from "@/server/services/character-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Character",
};

export default async function CharacterPage({
  params,
}: PageProps<"/characters/[characterId]">) {
  const { characterId } = await params;
  const character = await getCharacterProfile(characterId);

  if (!character) {
    notFound();
  }

  const user = await getCurrentUser().catch(() => null);

  return (
    <section className="mx-auto w-full max-w-6xl py-4 sm:py-8">
      <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
        {/* Ambient background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-40 -z-10 size-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-32 -z-10 size-96 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative p-4 sm:p-7 lg:p-10">
          <CharacterProfileView
            character={character}
            isOwner={Boolean(user && user.id === character.creatorId)}
          />
        </div>
      </div>
    </section>
  );
}
